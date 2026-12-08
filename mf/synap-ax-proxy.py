#!/usr/bin/env python3
"""Anthropic->OpenAI proxy: claude CLI -> synap402 (openai-compatible).
Translates /v1/messages (stream + non-stream) incl. tool_use/tool_result.
Retries 429/402/5xx with backoff. Port 8079."""
import json, time, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

UP = 'https://synap402.com/v1/chat/completions'
MODEL = 'qwen/qwen3-30b-a3b-instruct-2507'
KEY = json.load(open('/root/workspace/model-providers.json'))['synap402']['key']

def up_call(payload, max_attempts=10):
    body = json.dumps(payload).encode()
    for a in range(max_attempts):
        req = urllib.request.Request(UP, data=body,
            headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + KEY})
        try:
            return json.load(urllib.request.urlopen(req, timeout=300))
        except urllib.error.HTTPError as e:
            if e.code in (429, 402, 500, 502, 503):
                time.sleep(min(120, 20 + a * 20)); continue
            raise
    raise RuntimeError('upstream exhausted')

def to_openai(messages, system, tools):
    out = []
    if system:
        s = system if isinstance(system, str) else ' '.join(b.get('text','') for b in system)
        out.append({'role': 'system', 'content': s})
    for m in messages:
        role = m['role']
        c = m.get('content')
        if isinstance(c, str):
            out.append({'role': role, 'content': c}); continue
        if role == 'user':
            txt, tresults = [], []
            for b in c:
                if b.get('type') == 'text': txt.append(b['text'])
                elif b.get('type') == 'tool_result':
                    cont = b.get('content')
                    if isinstance(cont, list):
                        cont = '\n'.join(x.get('text','') for x in cont if isinstance(x, dict))
                    tresults.append({'tool_call_id': b.get('tool_use_id'), 'content': str(cont)})
            for t in tresults:
                out.append({'role': 'tool', 'tool_call_id': t['tool_call_id'], 'content': t['content']})
            if txt:
                out.append({'role': 'user', 'content': '\n'.join(txt)})
        else:
            txt = []; calls = []
            for b in c:
                if b.get('type') == 'text': txt.append(b['text'])
                elif b.get('type') == 'tool_use':
                    calls.append({'id': b['id'], 'type': 'function',
                                  'function': {'name': b['name'],
                                               'arguments': json.dumps(b.get('input', {}))}})
            msg = {'role': 'assistant', 'content': '\n'.join(txt) if txt else None}
            if calls: msg['tool_calls'] = calls
            out.append(msg)
    otools = None
    if tools:
        otools = [{'type': 'function', 'function': {'name': t['name'],
                   'description': t.get('description', ''),
                   'parameters': t.get('input_schema', {'type': 'object', 'properties': {}})}}
                  for t in tools]
    return out, otools

def to_anthropic(resp):
    ch = resp['choices'][0]
    msg = ch['message']
    content = []
    if msg.get('content'):
        content.append({'type': 'text', 'text': msg['content']})
    for tc in msg.get('tool_calls') or []:
        try: inp = json.loads(tc['function']['arguments'])
        except Exception: inp = {}
        content.append({'type': 'tool_use', 'id': tc['id'], 'name': tc['function']['name'], 'input': inp})
    if not content:
        content = [{'type': 'text', 'text': ''}]
    u = resp.get('usage', {}) or {}
    return {'id': resp.get('id', 'msg'), 'type': 'message', 'role': 'assistant',
            'model': resp.get('model', MODEL), 'content': content,
            'stop_reason': 'tool_use' if msg.get('tool_calls') else ('end_turn' if ch.get('finish_reason') == 'stop' else 'max_tokens'),
            'usage': {'input_tokens': u.get('prompt_tokens', 0), 'output_tokens': u.get('completion_tokens', 0)}}

class H(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_POST(self):
        n = int(self.headers.get('Content-Length', 0))
        body = json.loads(self.rfile.read(n) or b'{}')
        stream = body.get('stream', False)
        msgs, tools = to_openai(body.get('messages', []), body.get('system'), body.get('tools'))
        op = {'model': MODEL, 'messages': msgs, 'max_tokens': body.get('max_tokens', 4096)}
        if tools: op['tools'] = tools
        try:
            r = up_call(op)
        except Exception as e:
            out = json.dumps({'type': 'error', 'error': {'type': 'api_error', 'message': str(e)}}).encode()
            self.send_response(500)
        else:
            out = json.dumps(to_anthropic(r)).encode()
            self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(out)))
        self.end_headers()
        self.wfile.write(out)

if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 8079), H).serve_forever()

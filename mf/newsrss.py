#!/usr/bin/env python3
"""Fetch fresh world news via Google News RSS, curate to poster JSON via synap chat (tool-less)."""
import json, re, sys, urllib.request, html, time, xml.etree.ElementTree as ET

KEY = json.load(open('/root/workspace/model-providers.json'))['synap402']['key']
DAY = sys.argv[1] if len(sys.argv) > 1 else '6 December 2026'
QUERIES = [
    ('Europe', 'europe news today'), ('MiddleEast', 'middle east news today'),
    ('Asia', 'asia news today'), ('Americas', 'americas news today'),
    ('Africa', 'africa news today'), ('Oceania', 'australia oceania news today'),
    ('Europe', 'world breaking news'), ('Americas', 'US news today'),
    ('Asia', 'China Japan India news today'), ('MiddleEast', 'Israel Gaza Iran news today'),
    ('Americas', 'Latin America Brazil news'), ('Africa', 'Nigeria Kenya South Africa news'),
]
def fetch(q):
    url = 'https://news.google.com/rss/search?q=' + urllib.parse.quote(q) + '&hl=en-US&gl=US&ceid=US:en'
    try:
        raw = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
        root = ET.fromstring(raw)
        out = []
        for it in root.iter('item'):
            t = html.unescape(it.findtext('title') or '')
            d = html.unescape(re.sub('<[^>]+>', '', it.findtext('description') or ''))
            out.append({'headline': t.split(' - ')[0].strip(), 'src': t.split(' - ')[-1].strip(), 'desc': d.strip()[:400]})
        return out
    except Exception as e:
        print('rss err', q, e, file=sys.stderr); return []

pool = []
for reg, q in QUERIES:
    for it in fetch(q)[:12]:
        it['region'] = reg
        pool.append(it)
    time.sleep(1)
print('raw items:', len(pool), file=sys.stderr)

import urllib.parse
def chat(prompt, max_tokens=4000):
    body = json.dumps({'model': 'qwen/qwen3-30b-a3b-instruct-2507', 'max_tokens': max_tokens,
        'messages': [{'role': 'user', 'content': prompt}]}).encode()
    req = urllib.request.Request('https://synap402.com/v1/chat/completions', data=body,
        headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + KEY})
    r = json.load(urllib.request.urlopen(req, timeout=300))
    return r['choices'][0]['message']['content']

sel = json.dumps([{'region': p['region'], 'headline': p['headline'], 'desc': p['desc'][:220]} for p in pool[:110]], ensure_ascii=False)
prompt = f"""You are the editor of a world-news broadsheet poster for {DAY}. Below are raw news items scraped from RSS (may contain junk, duplicates, sports gossip). Curate EXACTLY 24 stories: cover all 6 regions (Europe, MiddleEast, Asia, Americas, Africa, Oceania) with at least 2 each, prefer hard news (conflict, politics, disaster, economy, landmark events) over fluff, drop duplicates/sports-transfer gossip. For each: region (one of the 6), place (city/country, short), headline (max 90 chars, factual), detail (max 160 chars, concrete facts/numbers from desc). Also produce 4 map_facts (short numeric bullet strings, max 90 chars each, e.g. \"13 killed in Kyiv during Dec 2-3 attacks\").
Return ONLY valid JSON: {{"stories":[{{"region","place","headline","detail"}}...24], "map_facts":["...","...","...","..."]}}

ITEMS:
{sel}"""

for attempt in range(3):
    try:
        txt = chat(prompt)
        m = re.search(r'\{.*\}', txt, re.S)
        data = json.loads(m.group(0))
        if len(data.get('stories', [])) >= 18:
            data['date'] = DAY
            data['sources_note'] = 'Google News RSS, curated ' + time.strftime('%Y-%m-%dT%H:%MZ')
            json.dump(data, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
            print('OK stories:', len(data['stories']), file=sys.stderr)
            sys.exit(0)
    except Exception as e:
        print('curate err', attempt, e, file=sys.stderr); time.sleep(10)
sys.exit(1)

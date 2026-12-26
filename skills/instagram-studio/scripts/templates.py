"""Query only the Instagram template catalog."""
import argparse, json, pathlib
folder=pathlib.Path(__file__).resolve().parent

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument('query')
    parser.add_argument('--limit',default=6,type=int)
    args=parser.parse_args()
    data=json.loads((folder/'hooks.json').read_text(encoding='utf8'))
    group={g['id']:g['name'] for g in data['groups']}
    q=args.query.casefold().strip()
    output=[v for v in data['hooks'] if any(q in x.casefold() for x in (v['id'],v['group'],group[v['group']],v['category'],v['template']))][:max(1,args.limit)]
    print(json.dumps(output,ensure_ascii=False,indent=2))

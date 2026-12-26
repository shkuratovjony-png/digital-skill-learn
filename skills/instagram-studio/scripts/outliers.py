"""Compare each Reel with its nearest comparable neighbours in the same profile."""
from collections import defaultdict
from datetime import date
from statistics import median
import json
import sys


def scan(posts):
    if not isinstance(posts, list) or not posts:
        raise ValueError("Нужен список Reels")
    groups = defaultdict(list)
    seen, omitted, ranking = set(), [], []
    for pos, post in enumerate(posts):
        if not isinstance(post, dict):
            raise ValueError("Нужно описание ролика")
        for field in ("account", "id", "date", "cohort"):
            if not isinstance(post.get(field), str) or not post[field].strip():
                raise ValueError("Укажите " + field)
        account = post["account"].strip().lstrip("@").lower()
        uid = post["id"].strip()
        if not account or (account, uid) in seen:
            raise ValueError("Пустой аккаунт или повторный id у одного автора")
        seen.add((account, uid))
        when = date.fromisoformat(post["date"])
        views = post.get("views")
        if views is not None and (type(views) is not int or views < 0):
            raise ValueError("Нужны целые просмотры или null")
        row = dict(account=account, id=uid, date=when.isoformat(),
                   cohort=post["cohort"].strip(), views=views, link=post.get("link"))
        reason = post.get("exclude")
        if reason or views is None:
            omitted.append(dict(row, reason=reason or "нет просмотров"))
            continue
        groups[(account, row["cohort"])].append((when, pos, row))
    for batch in groups.values():
        for day, pos, row in batch:
            peers = sorted((entry for entry in batch if entry[1] != pos),
                           key=lambda x: (abs((x[0] - day).days), x[0], x[1]))[:12]
            base = median(p[2]["views"] for p in peers) if peers else None
            multiple = row["views"] / base if base else None
            if not base:
                status = "нет базы"
            elif len(peers) < 10:
                status = "предварительно"
            elif row["views"] > 3 * base:
                status = "аномалия"
            else:
                status = "в пределах порога"
            ranking.append(dict(row, median=base, n=len(peers),
                                neighbours=[p[2]["id"] for p in peers],
                                multiple=round(multiple, 4) if multiple is not None else None,
                                status=status))
    ranking.sort(key=lambda x: (x["status"] == "аномалия",
                                x["multiple"] if x["multiple"] is not None else -1),
                 reverse=True)
    return {"ranked": ranking, "excluded": omitted}


if __name__ == "__main__":
    try:
        print(json.dumps(scan(json.load(sys.stdin)), ensure_ascii=False, indent=2, allow_nan=False))
    except (TypeError, ValueError, OverflowError) as exc:
        sys.exit("Проверь данные. " + str(exc))

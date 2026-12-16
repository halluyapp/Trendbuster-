"""Build client-safe aggregate analytics from the local WhatsApp ZIP.
Raw message bodies and full phone numbers are never written to src/data.json.
"""
from collections import Counter, defaultdict
from pathlib import Path
import datetime as dt
import hashlib
import json
import re
import statistics
import unicodedata
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ZIP_PATH = ROOT / "WhatsApp_Chat_with_Trendfuckinbusters______.zip"
OUT = ROOT / "src" / "data.json"
archive = zipfile.ZipFile(ZIP_PATH)
raw = archive.read(next(name for name in archive.namelist() if name.endswith(".txt")))
text = raw.decode("utf-8-sig", "replace")
start_re = re.compile(r"(?m)^(\d{1,2}/\d{1,2}/\d{2,4}), (\d{1,2}:\d{2}) - ")
starts = list(start_re.finditer(text))
records, system_rows, out_of_range = [], 0, []
for index, match in enumerate(starts):
    end = starts[index + 1].start() if index + 1 < len(starts) else len(text)
    segment = text[match.end():end].rstrip("\r\n")
    try:
        timestamp = dt.datetime.strptime(match.group(1) + " " + match.group(2), "%d/%m/%Y %H:%M")
    except ValueError:
        out_of_range.append({"date": match.group(1), "time": match.group(2)})
        continue
    if timestamp.year != 2026:
        out_of_range.append({"date": match.group(1), "time": match.group(2)})
        continue
    first_line = segment.split("\n", 1)[0]
    if ": " in first_line:
        sender, body = first_line.split(": ", 1)
        body = (body + segment[len(first_line):]).strip()
    elif re.search(r":\s*$", first_line):
        sender, body = first_line.rsplit(":", 1)[0], ""
    else:
        system_rows += 1
        continue
    records.append({"time": timestamp, "sender": sender, "body": body})
records.sort(key=lambda item: item["time"])

phone_prefix = re.compile(r"^\+?\d")
def display_name(name):
    if phone_prefix.match(name):
        digits = re.sub(r"\D", "", name)
        return f"Number ending {digits[-4:]}" if digits else "Number label"
    return name

def phone_tail(name):
    return re.sub(r"\D", "", name)[-4:] if phone_prefix.match(name) else ""

def counter_rows(counter, limit=10):
    return [{"name": display_name(name), "count": count} for name, count in counter.most_common(limit)]

message_counts = Counter(item["sender"] for item in records)
active_dates = defaultdict(set)
monthly_messages, daily_messages, hourly_messages, weekday_messages = (Counter() for _ in range(4))
monthly_by_member, member_hour = Counter(), Counter()
media_counts, blank_counts, deleted_counts, edited_counts = (Counter() for _ in range(4))
night_counts, question_counts, emoji_counts, mentions = (Counter() for _ in range(4))
member_emojis = Counter()
for item in records:
    timestamp, sender, body = item["time"], item["sender"], item["body"]
    month = timestamp.strftime("%Y-%m")
    active_dates[sender].add(timestamp.date())
    monthly_messages[month] += 1
    daily_messages[timestamp.date()] += 1
    hourly_messages[timestamp.hour] += 1
    weekday_messages[timestamp.strftime("%A")] += 1
    monthly_by_member[(month, sender)] += 1
    member_hour[(sender, timestamp.hour)] += 1
    if not body:
        blank_counts[sender] += 1
    if "<Media omitted>" in body:
        media_counts[sender] += 1
    if body.strip() == "This message was deleted":
        deleted_counts[sender] += 1
    if "<This message was edited>" in body:
        edited_counts[sender] += 1
    if timestamp.hour >= 22 or timestamp.hour < 5:
        night_counts[sender] += 1
    question_counts[sender] += body.count("?")
    for mention in re.finditer(r"@⁨([^⁩]+)⁩", body):
        mentions[mention.group(1)] += 1
    for char in body:
        codepoint = ord(char)
        if 0x1F000 <= codepoint <= 0x1FAFF or 0x2600 <= codepoint <= 0x27BF:
            emoji_counts[char] += 1
            member_emojis[(sender, char)] += 1

sorted_messages = sorted(message_counts.items(), key=lambda row: (-row[1], row[0].casefold()))
member_rank = {name: rank for rank, (name, _) in enumerate(sorted_messages, 1)}
sorted_active = sorted(((len(days), name) for name, days in active_dates.items()), key=lambda row: (-row[0], row[1].casefold()))
active_rank = {name: 1 + sum(len(other_days) > len(active_dates[name]) for other_days in active_dates.values()) for name in message_counts}

# Text analysis excludes blank entries, omitted media and deleted-message placeholders.
word_re = re.compile(r"[^\W\d_]+(?:['’][^\W\d_]+)*", re.UNICODE)
text_lengths, phrase_counts = [], Counter()
for item in records:
    body = item["body"]
    if not body or "<Media omitted>" in body or body.strip() == "This message was deleted":
        continue
    clean = body.replace("<This message was edited>", "").strip()
    words = []
    for word in word_re.findall(clean):
        word = unicodedata.normalize("NFKC", word).casefold().replace("’", "'")
        words.append(re.sub(r"(.)\1{2,}", r"\1\1", word))
    if words:
        text_lengths.append((len(words), len(clean), item["sender"], item["time"]))
        for size in (2, 3):
            for position in range(len(words) - size + 1):
                phrase_counts[tuple(words[position:position + size])] += 1

# Rolling hour and timing-based group cards.
left, rolling = 0, (0, None, None)
for right, item in enumerate(records):
    while records[left]["time"] < item["time"] - dt.timedelta(hours=1):
        left += 1
    if right - left + 1 > rolling[0]:
        rolling = (right - left + 1, records[left]["time"], item["time"])
longest_gap = (dt.timedelta(0), None, None)
closers, openers, handoffs = Counter(), Counter(), Counter()
three_hour_gaps = 0
for previous, current in zip(records, records[1:]):
    gap = current["time"] - previous["time"]
    if gap > longest_gap[0]:
        longest_gap = (gap, previous, current)
    if gap >= dt.timedelta(hours=3):
        three_hour_gaps += 1
        closers[previous["sender"]] += 1
        openers[current["sender"]] += 1
    if gap <= dt.timedelta(minutes=2) and previous["sender"] != current["sender"]:
        handoffs[tuple(sorted((previous["sender"], current["sender"])))]+=1

month_leaders = []
for month in sorted(monthly_messages):
    count, sender = max((count, sender) for (period, sender), count in monthly_by_member.items() if period == month)
    month_leaders.append({"month": month, "messages": monthly_messages[month], "leader": display_name(sender), "leaderMessages": count})

members = []
for sender, count in sorted_messages:
    leading_emoji = max(((count, emoji) for (owner, emoji), count in member_emojis.items() if owner == sender), default=(0, ""))[1]
    members.append({
        "id": hashlib.sha1(sender.encode()).hexdigest()[:10],
        "name": display_name(sender),
        "isNumberLabel": bool(phone_prefix.match(sender)),
        "numberTail": phone_tail(sender),
        "messages": count,
        "rank": member_rank[sender],
        "activeDays": len(active_dates[sender]),
        "activeDaysRank": active_rank[sender],
        "mediaMessages": media_counts[sender],
        "nightMessages": night_counts[sender],
        "questionMarks": question_counts[sender],
        "taggedCount": mentions[sender],
        "blankMessageRows": blank_counts[sender],
        "deletedMessageRows": deleted_counts[sender],
        "peakHour": max(range(24), key=lambda hour: member_hour[(sender, hour)]),
        "topEmoji": leading_emoji,
    })
longest_text = max(text_lengths, key=lambda row: row[0])
tag_targets = [{"name": display_name(name), "count": count, "isGroupTag": name.casefold() in {"all", "everyone"}} for name, count in mentions.most_common()]

result = {
    "title": "Trendbuster 2026",
    "theme": "The year we lost the plot",
    "period": {"start": "2026-09-05 08:23", "end": "2026-12-16 14:28", "activeDays": len(daily_messages), "label": "5 Sep – 16 Dec 2026"},
    "quality": {"sourceEntries": len(starts), "messageRows": len(records), "systemRows": system_rows, "senderLabels": len(message_counts),
                "blankMessageRows": sum(blank_counts.values()), "deletedMessageRows": sum(deleted_counts.values()),
                "editedMessageRows": sum(edited_counts.values()), "mediaMessageRows": sum(media_counts.values()), "outOfPeriod": out_of_range},
    "group": {
        "messages": len(records), "senderLabels": len(message_counts), "monthlyMessages": dict(sorted(monthly_messages.items())),
        "monthlyLeaders": month_leaders,
        "busiestDay": {"date": daily_messages.most_common(1)[0][0].isoformat(), "messages": daily_messages.most_common(1)[0][1]},
        "peakHour": {"hour": hourly_messages.most_common(1)[0][0], "messages": hourly_messages.most_common(1)[0][1]},
        "hourlyMessages": {str(hour): hourly_messages[hour] for hour in range(24)},
        "peakWeekday": {"day": weekday_messages.most_common(1)[0][0], "messages": weekday_messages.most_common(1)[0][1]},
        "rollingHour": {"messages": rolling[0], "start": rolling[1].isoformat(timespec="minutes"), "end": rolling[2].isoformat(timespec="minutes")},
        "averageMessagesPerActiveDay": round(len(records) / len(daily_messages), 1),
        "medianMessagesPerActiveDay": statistics.median(daily_messages.values()),
        "messageLeaders": [{"name": display_name(name), "messages": count, "rank": rank} for rank, (name, count) in enumerate(sorted_messages[:10], 1)],
        "activeDayLeaders": [{"name": display_name(name), "activeDays": days, "rank": rank} for rank, (days, name) in enumerate(sorted_active[:10], 1)],
        "nightLeaders": counter_rows(night_counts), "mediaLeaders": counter_rows(media_counts),
        "questionLeaders": counter_rows(question_counts), "emojiCounts": dict(emoji_counts.most_common(15)),
        "tagTargets": tag_targets,
        "phrasePairs": [{"phrase": " ".join(phrase), "count": count} for phrase, count in phrase_counts.most_common(20)],
        "textStats": {"textMessages": len(text_lengths), "meanWords": round(statistics.mean(row[0] for row in text_lengths), 2),
                       "medianWords": statistics.median(row[0] for row in text_lengths), "longestWords": longest_text[0],
                       "longestAuthor": display_name(longest_text[2])},
        "quietGap": {"minutes": int(longest_gap[0].total_seconds() / 60), "from": longest_gap[1]["time"].isoformat(timespec="minutes"),
                     "lastSender": display_name(longest_gap[1]["sender"]), "to": longest_gap[2]["time"].isoformat(timespec="minutes"),
                     "nextSender": display_name(longest_gap[2]["sender"])},
        "threeHourPauses": {"count": three_hour_gaps, "closers": counter_rows(closers), "openers": counter_rows(openers)},
        "twoMinuteHandoffs": [{"members": [display_name(name) for name in pair], "count": count} for pair, count in handoffs.most_common(10)],
    },
    "members": members,
}
OUT.parent.mkdir(exist_ok=True, parents=True)
OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Prepared {len(members)} sender labels in {OUT.relative_to(ROOT)}; raw message bodies and full phone numbers excluded.")

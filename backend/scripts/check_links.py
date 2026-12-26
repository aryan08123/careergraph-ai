"""Checks that every URL in the knowledge base opens. Run: python -m scripts.check_links"""
import urllib.error
import urllib.request

from app.rag.ingest import load_resources

HEADERS = {"User-Agent": "Mozilla/5.0 (CareerGraph AI link checker)"}


def check(url):
    last = "no response"
    for method in ("HEAD", "GET"):
        request = urllib.request.Request(url, headers=HEADERS, method=method)
        try:
            with urllib.request.urlopen(request, timeout=15) as response:
                return response.status, response.geturl()
        except urllib.error.HTTPError as error:
            last = error.code
        except Exception as error:
            last = type(error).__name__
    return last, url


failures = []
for item in load_resources():
    status, final_url = check(item["url"])
    ok = isinstance(status, int) and 200 <= status < 400
    note = "" if final_url == item["url"] else f"  -> redirects to {final_url}"
    print(f"{'OK  ' if ok else 'FAIL'} {status}  {item['id']}{note}")
    if not ok:
        failures.append(item)

print(f"\n{len(failures)} problem(s).")
for item in failures:
    print(f"  {item['id']}: {item['url']}")

    
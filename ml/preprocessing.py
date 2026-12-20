import re, unicodedata

def clean(title):
    s=unicodedata.normalize('NFKC',title).lower().strip()
    return re.sub(r'^(?:\[?(?:bug|enh|docs?|qst|question|api|perf|tst|depr|cln|ref|reg|bld|style|ci|typ|err|compat|feature request)\]?\s*(?::\s*|\s*-\s*|\s+))+','',s).strip()


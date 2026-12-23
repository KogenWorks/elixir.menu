"""Tag every outbound product link in published build output with utm_source=elixirmenu."""
import html
import json
import re
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit

PARAMETER = 'utm_source=elixirmenu'
WHOLE_URL = re.compile(r'^https?://\S+$', re.IGNORECASE)
IDENTIFYING_KEYS = {'$schema', '$id', '@id', '@context', 'sameAs'}

EXCEPTED_HOSTS = {
    'stack.menu',
    'elixir.menu',
    'kogen.dev',
    'optimum.ba',
    'almirsarajcic.com',
    'phx.tools',
    'scripts.sil.org',
    'html.spec.whatwg.org',
    'fetch.spec.whatwg.org',
    'www.w3.org',
    'schema.org',
    'json-schema.org',
    'www.sitemaps.org',
    'www.ftc.gov',
    'elixir-hub.com',
    'localhost',
    '127.0.0.1',
    'example.com',
}

EXCEPTED_UNDER = (
    ('github.com', ['KogenWorks']),
    ('github.com', ['optimumBA']),
    ('x.com', ['optimumBA']),
    ('www.linkedin.com', ['company', 'optimum-tech-llc']),
    ('www.cloudflare.com', ['privacypolicy']),
    ('plausible.io', ['data-policy']),
)

HTML_TOKEN = re.compile(
    r'(<!--[\s\S]*?-->)|'
    r'(<(?:script|style)\b[\s\S]*?</(?:script|style)>)|'
    r'(<a\b[^>]*>)',
    re.IGNORECASE,
)
HREF_ATTR = re.compile(r'(\shref\s*=\s*)(?:"([^"]*)"|\'([^\']*)\')', re.IGNORECASE)

PROSE_TOKEN = re.compile(
    r'(^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$)|'
    r'(`[^`\n]*`)|'
    r'(!\[(?:\\.|[^\]\\])*\]\([^)\s]*\))|'
    r'(\[(?:\\.|[^\]\\])*\]\()([^)\s]+)(\))|'
    r'(https?://[^\s<>()[\]`"\']+)',
    re.MULTILINE,
)

FENCED_JSON = re.compile(r'^(```json\n)([\s\S]*?)(\n```)$', re.MULTILINE)


def is_published(path: Path) -> bool:
    name = path.name
    return name.endswith(('.html', '.md', '.txt', '.json')) or name.startswith(('LICENSE', 'NOTICE'))


def is_excepted(address: str) -> bool:
    parsed = urlsplit(address)
    if parsed.scheme.lower() not in ('http', 'https'):
        return True
    host = (parsed.hostname or '').lower()
    if host in EXCEPTED_HOSTS:
        return True
    segments = [s for s in parsed.path.split('/') if s]
    if segments and 'LICENSE' in segments[-1]:
        return True
    for owner, prefix in EXCEPTED_UNDER:
        if host == owner and segments[:len(prefix)] == prefix:
            return True
    return False


def tag_url(address: str) -> str:
    parsed = urlsplit(address)
    if parsed.scheme.lower() not in ('http', 'https'):
        return address
    if is_excepted(address):
        return address
    if any(key == 'utm_source' for key, _ in parse_qsl(parsed.query, keep_blank_values=True)):
        return address
    hash_idx = address.find('#')
    if hash_idx != -1:
        before_hash, frag = address[:hash_idx], address[hash_idx:]
    else:
        before_hash, frag = address, ''
    if '?' in before_hash:
        sep = '' if before_hash.endswith(('?', '&')) else '&'
    else:
        sep = '?'
    return f'{before_hash}{sep}{PARAMETER}{frag}'


def _tag_html_href(raw_href: str) -> str:
    decoded = html.unescape(raw_href)
    tagged = tag_url(decoded)
    if tagged == decoded:
        return raw_href
    hash_idx = raw_href.find('#')
    if hash_idx != -1:
        before_hash, frag = raw_href[:hash_idx], raw_href[hash_idx:]
    else:
        before_hash, frag = raw_href, ''
    if '?' in before_hash:
        sep = '' if before_hash.endswith(('?', '&', '&amp;')) else '&amp;'
    else:
        sep = '?'
    return f'{before_hash}{sep}{PARAMETER}{frag}'


def tag_html(text: str) -> str:
    def replace_token(match: re.Match) -> str:
        anchor = match.group(3)
        if anchor is None:
            return match.group(0)

        def replace_href(attr_match: re.Match) -> str:
            prefix = attr_match.group(1)
            if attr_match.group(2) is not None:
                return f'{prefix}"{_tag_html_href(attr_match.group(2))}"'
            return f"{prefix}'{_tag_html_href(attr_match.group(3))}'"

        return HREF_ATTR.sub(replace_href, anchor)

    return HTML_TOKEN.sub(replace_token, text)


def _tag_json_value(value):
    if isinstance(value, str):
        if WHOLE_URL.match(value):
            tagged = tag_url(value)
            return tagged, tagged != value
        return value, False
    if isinstance(value, list):
        changed = False
        result = []
        for item in value:
            new_item, item_changed = _tag_json_value(item)
            changed = changed or item_changed
            result.append(new_item)
        return result, changed
    if isinstance(value, dict):
        changed = False
        result = {}
        for key, child in value.items():
            if key in IDENTIFYING_KEYS:
                result[key] = child
            else:
                new_child, child_changed = _tag_json_value(child)
                changed = changed or child_changed
                result[key] = new_child
        return result, changed
    return value, False


def tag_json(text: str) -> str:
    data = json.loads(text)
    updated, changed = _tag_json_value(data)
    if not changed:
        return text
    return json.dumps(updated, ensure_ascii=False, indent=2) + '\n'


def tag_prose(text: str) -> str:
    def replace_token(match: re.Match) -> str:
        if match.group(1) is not None or match.group(2) is not None or match.group(3) is not None:
            return match.group(0)
        if match.group(5) is not None:
            return f'{match.group(4)}{tag_url(match.group(5))}{match.group(6)}'
        raw = match.group(7)
        stripped = raw.rstrip('.,;:!?*')
        suffix = raw[len(stripped):]
        return f'{tag_url(stripped)}{suffix}'

    return PROSE_TOKEN.sub(replace_token, text)


def tag_json_markdown(text: str) -> str:
    found = FENCED_JSON.search(text)
    if not found:
        return tag_prose(text)
    data = json.loads(found.group(2))
    updated, changed = _tag_json_value(data)
    block = (
        f'{found.group(1)}{json.dumps(updated, ensure_ascii=False, indent=2)}{found.group(3)}'
        if changed
        else found.group(0)
    )
    return tag_prose(text[:found.start()]) + block + tag_prose(text[found.end():])


def tag_dist(dist: Path) -> None:
    for path in sorted(dist.rglob('*')):
        if not path.is_file() or not is_published(path):
            continue
        original = path.read_text()
        if path.name.endswith('.html'):
            updated = tag_html(original)
        elif path.name.endswith('.json'):
            updated = tag_json(original)
        elif path.name.endswith('.json.md'):
            updated = tag_json_markdown(original)
        else:
            updated = tag_prose(original)
        if updated != original:
            path.write_text(updated)

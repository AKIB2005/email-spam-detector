"""Experimental contract v2; not used by the production classifier."""
import re
import unicodedata

ENTITIES = {"amp": "&", "lt": "<", "gt": ">", "quot": '"', "apos": "'", "nbsp": " "}
ENTITY = re.compile(r"&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp);", re.I)
ZERO_WIDTH = re.compile("[\u200b-\u200d\ufeff]")


def decode(match):
    value = match.group(1).lower()
    if not value.startswith('#'):
        return ENTITIES[value]
    digits = value[2:] if value.startswith('#x') else value[1:]
    digits = digits.lstrip('0') or '0'
    if len(digits) > (6 if value.startswith('#x') else 7):
        return '\ufffd'
    number = int(digits, 16 if value.startswith('#x') else 10)
    return chr(number) if 0 < number <= 0x10ffff and not 0xd800 <= number <= 0xdfff else '\ufffd'


def normalize(text):
    text = unicodedata.normalize('NFKC', str(text or ''))
    text = ENTITY.sub(decode, text)
    text = ZERO_WIDTH.sub('', text)
    text = re.sub(r'<(script|style)\b[^>]*>[\s\S]*?</\1\s*>', ' ', text, flags=re.I)
    text = re.sub(r'<[^>]*>', ' ', text)
    # ASCII lowercase only: stable across Python and JavaScript Unicode versions.
    text = re.sub('[A-Z]', lambda m: m.group().lower(), text)
    # Join single ASCII letters separated by spaces/dots; intentionally conservative.
    text = re.sub(r'(?<![A-Za-z])(?:[a-z][ .]){2,}[a-z](?![A-Za-z])', lambda m: re.sub(r'[ .]', '', m.group()), text)
    return re.sub(r'\s+', ' ', text).strip()


def prepare(subject, body):
    return {'subject': normalize(subject), 'body': normalize(body)}


def ngrams(text, n, mode='word'):
    if not isinstance(n, int) or n < 1 or mode not in ('word', 'char'):
        raise ValueError('invalid n-gram parameters')
    units = text.split() if mode == 'word' else list(text)
    return [(' ' if mode == 'word' else '').join(units[i:i+n]) for i in range(len(units)-n+1)]

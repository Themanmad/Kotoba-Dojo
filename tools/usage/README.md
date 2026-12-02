# Usage data (topics, collocations, word notes, grammar mistakes)

Hand-written for Kotoba Dojo. Edit the lists, then regenerate `src/js/44-usage-data.js`:

```
git clone --depth 1 https://github.com/stephenmk/yomitan-jlpt-vocab
JLPT_CSV_DIR=yomitan-jlpt-vocab/original_data python3 tools/usage/build_js.py
node build.mjs
```

- `topics_src.py` — words per topic, written `kanji|reading` (or kana alone).
- `words_src.py` — `C`: collocations and the words they show on; `N`: notes on common mistakes with a word.
- `grammar_src.py` — common mistakes per grammar point, keyed by the exact hanabira.org title.

Each word is resolved to its JMdict sequence number through the JLPT lists, so it lands on the right
entry (箸 and 橋 are both はし). Words not in the lists fall back to spelling|reading, which matches
textbook and deck words. The script prints how many words it couldn't number.

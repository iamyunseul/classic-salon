# Bundled original editions

These complete English texts allow the default library to open when Project
Gutenberg is unavailable. Sources and edition URLs are recorded in
`../data/book_sources.json`, keyed by the Gutendex/Gutenberg book ID.

- GITenberg texts retain the original Project Gutenberg notices and license.
- The Great Gatsby (64317) and The Blue Castle (67979) use the Standard Ebooks
  editions. Their chapter sections were converted to plain text; navigation and
  website material were excluded. These editions may differ in spelling and
  punctuation from the Gutenberg editions.

Do not remove these files during deployment. Additional successfully fetched
texts are stored separately in `.cache/texts/` and should be kept on a persistent
volume when deploying the Python server.

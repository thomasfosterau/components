---
'@thomasfosterau/components-import': minor
---

`ImportMapper` works with the tables of a Word document: pass `Docx.format` from `@thomasfosterau/effect-document/ooxml` in `formats`. A table whose first row is all text is taken to have a header, though Word seldom says so. Tables without a caption are told apart by the start of their first row, which `untitledTableLabel` now receives.

SELF-HOSTED PERSIAN FONT (recommended, especially for readers in Iran)

The site loads Vazirmatn from Google Fonts. Google Fonts can be slow or blocked
in some countries, so you can host the font yourself:

1. Download Vazirmatn (free, SIL Open Font License):
   https://github.com/rastikerdar/vazirmatn  -> Releases -> download the zip
2. Inside the zip find the web font file  Vazirmatn[wght].woff2
   (the variable font that contains every weight).
3. Copy it into THIS folder and rename it exactly:   vazirmatn.woff2

That is all - the site picks it up automatically. If the file is missing,
the site falls back to Google Fonts, and then to Tahoma / system fonts.

Optional: the headline uses "Aref Ruqaa" and the meme captions use "Lalezar"
(both on Google Fonts). If they cannot load, Vazirmatn is used instead, so
nothing breaks. To self-host them too, save them as aref-ruqaa-700.woff2 and
lalezar.woff2 here (see the @font-face rules at the top of style.css).

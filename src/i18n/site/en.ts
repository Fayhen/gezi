export const en = {
  nav: {
    label: 'Main',
    menu: 'Menu',
    editor: 'Editor',
    templates: 'Templates',
    howToPrint: 'How to print',
    about: 'About',
    licenses: 'Licenses',
  },
  footer: {
    label: 'Site',
    tagline:
      'A free, open-source generator of paper for writing Chinese. No sign-up, no ads, no watermark.',
    github: 'Code on GitHub',
    version: 'Version {version}',
    build: 'Build {id}',
  },
  breadcrumb: { label: 'Breadcrumb' },
  editor: {
    appName: 'Gézi Chinese writing paper generator',
  },
  families: {
    pinyin: 'Pinyin',
    composition: 'Composition',
  },
  gallery: {
    metaTitle: 'Chinese writing paper templates: 田字格, 米字格, pinyin, free PDF | Gézi',
    metaDescription:
      'Fifteen free templates of Chinese writing paper: tian zi ge, mi zi ge, pinyin lines and composition paper. Vector PDF in A4 and Letter, no sign-up.',
    title: 'Sheet templates',
    intro:
      'Ready-made sheets as vector PDF. Download one straight away, or open it in the editor to change the size, the colour and the lines.',
    paper: 'Paper',
    filter: 'Grid type',
    all: 'All',
    count: { one: '{count} template', other: '{count} templates' },
    cells: { one: '{count} square', other: '{count} squares' },
    rows: { one: '{count} line', other: '{count} lines' },
    meta: '{count} · {paper}',
    download: 'Download {name} as a {paper} PDF',
  },
  template: {
    metaTitle: '{hanzi} {measure} ({pinyin}): free printable PDF | Gézi',
    metaTitleNoMeasure: '{hanzi} ({pinyin}): free printable PDF | Gézi',
    metaDescription:
      '{name}: {summary}. Free vector PDF in A4 and Letter, exact to the millimetre, with no sign-up and no watermark.',
    eyebrow: 'Free template · Vector PDF',
    titleRest: '({pinyin}) {measure}: free PDF',
    titleRestNoMeasure: '({pinyin}): free PDF',
    measureCell: '{cell}\u00a0mm',
    measureCount: '{count}',
    figureAlt: 'Preview of the {name} sheet on A4: {summary}',
    figcaption:
      'Preview of the A4 sheet. The PDF is vector, so the lines stay sharp on any printer.',
    summaryCells: '{cols} × {rows} = {count} squares of {cell} mm',
    summaryLines: '{rows} lines of four-line pinyin staff',
    downloadA4: 'Download A4',
    downloadLetter: 'Download Letter',
    customize: 'Customise in the editor',
    otherColors: 'Other colours',
    colorLink: 'Download in {style}, {paper}',
    trust: { signup: 'No sign-up', ads: 'No ads', watermark: 'No watermark' },
    facts: {
      label: 'Sheet details',
      cell: 'Cell',
      grid: 'Grid',
      lines: 'Lines',
      margins: 'Margins',
      gridValue: '{a4} on A4 · {letter} on Letter',
      gridCount: '{cols} × {rows} = {count}',
      rowsValue: '{a4} lines on A4 · {letter} on Letter',
      linesValue: '{style} {line} · guides {guide}',
      linesValueNoGuides: '{style} {line}',
      marginsEven: '{sides} mm at the sides · {top} mm at the top and bottom',
      marginsUneven: '{sides} mm at the sides · {top} mm at the top · {bottom} mm at the bottom',
    },
    purposeTitle: 'What this sheet is for',
    purpose: {
      tian: 'The 田字格 splits each square into four with a dashed cross. The cross marks the centre of the character and shows where each stroke starts and ends, which makes it the most common practice paper in Chinese primary schools.',
      mi: 'The 米字格 adds the two diagonals to the cross of the 田字格. The diagonals help with slanted strokes such as 撇 and 捺, and with characters whose balance depends on them, such as 米, 水 and 永.',
      fang: 'The 方格 is a plain square with no guides inside. It suits learners who already place strokes with confidence and want to write at a steady size, without lines that suggest where each stroke goes.',
      jing: 'The 井字格 divides the square into nine equal parts with lines at one third and two thirds. It helps to see the proportions of characters built in three parts, such as 树 or 意.',
      huigong:
        'The 回宫格 draws a smaller square in the middle of each cell. Most characters keep their densest strokes inside that central square, so it trains a compact, well-centred character.',
      mihuigong:
        'The 米字回宫格 joins the diagonals of the 米字格 and the inner square of the 回宫格. It is the most guided grid of the set, useful for copying calligraphy models closely.',
      pinyin:
        'The 拼音田字格 puts a four-line pinyin staff above each row of 田字格. You write the pinyin with its tone marks on top and the character below, the way first-year textbooks in China present new words.',
      pinyinLines:
        'The 四线三格 is the four-line staff for pinyin, the same one children use for the Latin alphabet in China. Short letters sit in the middle band; letters with ascenders and descenders reach the outer lines.',
      composition:
        'The 作文纸 is composition paper: rows of small squares with a gap between them, one character or punctuation mark per square. The counter in the margin keeps track of the length of the text.',
    },
    sizeAdvice: {
      large:
        'At {cell} mm there is room for every stroke, which suits children and the first weeks of study.',
      medium:
        'At {cell} mm the character has room to breathe and still fits many words on a page: a good size once the basic strokes are familiar.',
      small:
        'At {cell} mm the characters come close to everyday handwriting. Move to this size when your strokes are steady at 16 mm.',
      composition:
        'At {cell} mm this is the size of school composition paper, for writing whole texts.',
    },
    howToTitle: 'How to use this sheet',
    steps: {
      print: {
        title: 'Print at actual size',
        text: 'In the print dialog choose "Actual size" or "100%", never "Fit to page". The squares then measure exactly what this page says.',
      },
      centre: {
        title: 'Start from the middle',
        text: 'Aim for the centre of the square and let the character fill about three quarters of it. The guides, or the edges on plain squares, show where the middle is.',
      },
      smaller: {
        title: 'Go smaller step by step',
        text: 'When your strokes look steady, move to a smaller cell: 20, then 16, then 12 mm, and finally 9 mm composition paper.',
      },
    },
    tipsTitle: 'Writing tips',
    tips: {
      tian: 'Use the horizontal line of the cross to check that horizontal strokes are level, and the vertical line to keep the main vertical stroke straight and centred.',
      mi: 'Follow a diagonal with the brush or pen when you write 撇 and 捺: if the stroke crosses the guide at the centre, the character usually looks balanced.',
      fang: 'Without guides, look at the white space: keep the gaps between strokes even and leave a thin margin around the character on all four sides.',
      jing: 'For characters with three parts side by side, give each part one column of the grid; for those stacked top to bottom, give each part one row.',
      huigong:
        'Write the core of the character inside the inner square and let only the long strokes reach out towards the edges of the cell.',
      mihuigong:
        'Copy a model character first with every guide in view, then write it again looking only at the inner square to see whether the proportions hold.',
      pinyin:
        'Write the pinyin first, tone marks included, then the character under it. Saying the syllable aloud as you write ties the sound to the shape.',
      pinyinLines:
        'Keep a, c, e and other short letters inside the middle band. Tone marks go just above the letters, in the top band.',
      composition:
        'Indent the first line of each paragraph by two squares, and give each punctuation mark a square of its own, as in Chinese school compositions.',
    },
    faqTitle: 'Frequently asked questions',
    faq: {
      size: {
        q: 'Which cell size should I choose?',
        a: 'For children and for the first weeks of study, 20 mm. For most adult learners, 16 mm. Once the strokes are steady, 12 mm; for writing whole texts, 9 mm composition paper.',
      },
      print: {
        q: 'How do I print at the exact size?',
        a: 'Open the PDF and choose "Actual size" or "100%" in the print dialog. To check, turn on the scale ruler in the editor: it prints a 50 mm line that you can measure with a ruler.',
      },
      paper: {
        q: 'A4 or Letter?',
        a: 'Pick the paper loaded in your printer. A4 is the standard in most countries; Letter is used in the United States, Canada and parts of Latin America. Both PDFs keep the same cell size and fit as many squares as the page allows.',
      },
      classroom: {
        q: 'Can I print copies for my class?',
        a: 'Yes. The sheets are released under CC0: print as many as you need, for a class, a course book or a product, with no credit required.',
      },
    },
    kindFaq: {
      tian: {
        q: 'What is the difference between 田字格 and 米字格?',
        a: 'The 田字格 has only the cross through the centre. The 米字格 adds the two diagonals, which help with slanted strokes. Start with 田字格; switch to 米字格 if diagonal strokes keep coming out crooked.',
      },
      mi: {
        q: 'When is 米字格 better than 田字格?',
        a: 'When the hard part is the slanted strokes. The diagonals show the angle of 撇 and 捺 and help to balance characters such as 人, 大 and 文.',
      },
      fang: {
        q: 'Is a plain square good for beginners?',
        a: 'It works, but guides help more at first. Many learners start on 田字格 and move to plain squares once they place strokes without help.',
      },
      jing: {
        q: 'What is 九宫格?',
        a: 'Another name for the same grid: the two lines in each direction create nine boxes, 九宫, which is why it is also called 九宫格.',
      },
      huigong: {
        q: 'Why is the inner square half the size of the cell?',
        a: 'With the inner square at half of the side, the densest part of most characters fits inside it. In the editor you can change the ratio from 0.3 to 0.8.',
      },
      mihuigong: {
        q: 'Is 米字回宫格 too busy for beginners?',
        a: 'For a first contact, perhaps. It shines when copying a model stroke by stroke. For everyday practice, 田字格 or 米字格 are lighter on the eye.',
      },
      pinyin: {
        q: 'Where do the tone marks go?',
        a: 'Above the vowel, in the top band of the four lines. On ü, the tone mark goes above the two dots, as in lǜ.',
      },
      pinyinLines: {
        q: 'Which letters go in which band?',
        a: 'Short letters such as a, e, o and n stay in the middle band. Letters with ascenders, such as b, d and h, reach the top line; letters with descenders, such as g, p and y, reach the bottom one.',
      },
      composition: {
        q: 'Why is there a number in the margin?',
        a: 'It counts the squares, so you know how long the text is without counting by hand. In the editor you can show it every 100 squares or at the end of every line.',
      },
    },
    relatedTitle: 'Other templates',
    seeAll: 'See all templates',
  },
  howToPrint: {
    metaTitle: 'How to print Chinese writing paper at the exact size | Gézi',
    metaDescription:
      'Print 田字格 and other Gézi sheets at 100% so every square measures what it should, and check the scale with the 50 mm ruler.',
    title: 'How to print at the exact size',
    intro:
      'A 16 mm square only measures 16 mm if nothing scales the page on its way to the printer. These steps take a minute and work in any browser.',
    sections: {
      pdf: {
        title: 'Print the PDF, not the web page',
        text: 'Download the PDF, or use the Print button in the editor, which opens the PDF in the browser viewer. Printing the web page itself would change the scale and drop the lines drawn as backgrounds.',
      },
      scale: {
        title: 'Choose actual size',
        text: 'In the print dialog, look for "Actual size", "100%" or "Scale: 100". Avoid "Fit to page", "Shrink oversized pages" and "Fit to printable area": they shrink the sheet by a few per cent.',
      },
      ruler: {
        title: 'Check with the 50 mm ruler',
        text: 'In the editor, open the Page section and turn on the scale ruler. It prints a 50 mm line with a mark every 10 mm in the bottom margin. Measure it: up to half a millimetre off is normal for home printers.',
      },
      paper: {
        title: 'Match the paper',
        text: 'Choose A4 or Letter to match the paper in the printer. Letter is wider and shorter than A4; a sheet printed on the wrong paper gets cut or scaled.',
      },
      ink: {
        title: 'Save ink',
        text: 'The Black style uses dark grey outlines and light grey guides, which costs less ink than colour and photocopies well.',
      },
      smaller: {
        title: 'If the squares still come out small',
        text: 'Some printer drivers add their own scaling. Look in the driver preferences for options such as "borderless" or "fit to page" and turn them off, then print again.',
      },
    },
  },
  about: {
    metaTitle: 'About Gézi: free and open-source Chinese writing paper | Gézi',
    metaDescription:
      'Gézi makes exact, vector PDF paper for writing Chinese characters, in the browser, with no sign-up, no ads and no tracking.',
    title: 'About Gézi',
    sections: {
      what: {
        title: 'What it is',
        text: 'Gézi (格子, "grid") makes paper for writing Chinese: 田字格, 米字格, 方格, 井字格, 回宫格, pinyin lines and composition paper. You choose the grid, the cell size, the colours and the page, and download a vector PDF.',
      },
      why: {
        title: 'Why it exists',
        text: 'Searching for this paper often leads to sites that ask for an e-mail address, limit the number of pages or print their brand on every sheet. Gézi does none of that: the sheets are free, exact to the millimetre and yours to use.',
      },
      privacy: {
        title: 'Privacy',
        text: 'Everything runs in your browser. Gézi has no accounts, no cookies and no trackers, and no data about your sheets leaves your device. After the first visit, the editor also works offline.',
      },
      open: {
        title: 'Open source',
        text: 'The code is MIT-licensed and lives on GitHub. Bug reports and suggestions are welcome as issues there.',
      },
    },
    github: 'See the code on GitHub',
    version: {
      title: 'Version',
      text: 'This is Gézi {version} (build {commit}).',
      changes: 'See what changed in each version',
    },
  },
  licenses: {
    metaTitle: 'Licenses and credits | Gézi',
    metaDescription:
      'Licenses of the Gézi code, of the sheets it generates and of the fonts it uses.',
    title: 'Licenses and credits',
    code: {
      title: 'Code',
      text: 'The source code of Gézi is released under the MIT License.',
    },
    sheets: {
      title: 'Sheets',
      text: 'The sheets you generate are released under CC0 1.0: they belong to you, with no credit required, including for commercial use in classes and course books.',
      strokesCaveat:
        'One exception: the stroke order drawings come from the Arphic data below and stay under the Arphic Public License.',
    },
    fonts: {
      title: 'Fonts',
      intro:
        'All four fonts are served by the site itself, never by a third party, under the SIL Open Font License 1.1. The three used on the sheets are also embedded in the PDFs, only with the characters each sheet uses.',
      sourceSans:
        'Source Sans 3, by Adobe: interface and PDF text. The cuts used in the PDFs are named Gezi Sans, since the license reserves the name “Source”.',
      notoSansSc: 'Noto Sans SC, by Google and Adobe: Hanzi in sheet headers.',
      wenkai: 'LXGW WenKai, by LXGW: Hanzi in the interface.',
      wenkaiGb:
        'LXGW WenKai GB, by LXGW: models in calligraphy sheets, in the mainland standard forms. Served as Gezi Model Kai, since the license reserves the original name for the unmodified font.',
    },
    strokes: {
      title: 'Stroke order data',
      text: 'The stroke order comes from hanzi-writer-data, by David Chanin, derived from the Make Me a Hanzi project, which draws on the AR PL KaitiM fonts by Arphic Technology. The data is released under the Arphic Public License and served unchanged by the site itself, with the license file next to it. Only the characters on your sheet are downloaded. It comes with no warranty.',
      licenseLink: 'Read the Arphic Public License',
    },
    software: {
      title: 'Software',
      text: 'The site is built with Astro, Preact, @preact/signals, Zod, @cantoo/pdf-lib and @cantoo/fontkit, all under the MIT License.',
    },
    licenseLink: 'Read the license',
  },
};

export type SiteMessages = typeof en;

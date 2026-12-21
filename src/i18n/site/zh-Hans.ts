import type { SiteMessages } from './en';

export const zhHans: SiteMessages = {
  nav: {
    label: '主导航',
    menu: '菜单',
    editor: '编辑器',
    templates: '模板',
    howToPrint: '如何打印',
    about: '关于',
    licenses: '许可与致谢',
  },
  footer: {
    label: '网站',
    tagline: '免费、开源的汉字练习纸生成器。无需注册，没有广告，没有水印。',
    github: 'GitHub 上的代码',
    version: '版本 {version}',
    build: '构建 {id}',
  },
  breadcrumb: { label: '面包屑导航' },
  editor: {
    appName: 'Gézi（格子）汉字练习纸生成器',
  },
  families: {
    pinyin: '拼音',
    composition: '作文纸',
  },
  gallery: {
    metaTitle: '汉字练习纸模板：田字格、米字格、拼音、作文纸，免费 PDF | Gézi',
    metaDescription:
      '十五种免费汉字练习纸模板：田字格、米字格、四线三格和作文纸。A4 与 Letter 矢量 PDF，无需注册。',
    title: '练习纸模板',
    intro: '现成的矢量 PDF 练习纸。可以直接下载，也可以在编辑器里调整格子大小、颜色和线条。',
    paper: '纸张',
    filter: '格子类型',
    all: '全部',
    count: { one: '{count} 个模板', other: '{count} 个模板' },
    cells: { one: '{count} 格', other: '{count} 格' },
    rows: { one: '{count} 行', other: '{count} 行' },
    meta: '{count} · {paper}',
    download: '下载 {name} 的 {paper} 版 PDF',
  },
  template: {
    metaTitle: '{hanzi} {measure}（{pinyin}）：免费打印 PDF | Gézi',
    metaTitleNoMeasure: '{hanzi}（{pinyin}）：免费打印 PDF | Gézi',
    metaDescription:
      '{name}：{summary}。免费矢量 PDF，A4 与 Letter，尺寸精确到毫米，无需注册，没有水印。',
    eyebrow: '免费模板 · 矢量 PDF',
    titleRest: '（{pinyin}）{measure}：免费 PDF',
    titleRestNoMeasure: '（{pinyin}）：免费 PDF',
    measureCell: '{cell}\u00a0mm',
    measureCount: '{count} 格',
    figureAlt: '{name} A4 练习纸预览：{summary}',
    figcaption: 'A4 练习纸预览。PDF 为矢量格式，任何打印机都能印出清晰的线条。',
    summaryCells: '{cols} × {rows} = {count} 个 {cell} mm 的格子',
    summaryLines: '{rows} 行四线三格',
    downloadA4: '下载 A4',
    downloadLetter: '下载 Letter',
    customize: '在编辑器中调整',
    otherColors: '其他颜色',
    colorLink: '下载 {paper} {style}版',
    trust: { signup: '无需注册', ads: '没有广告', watermark: '没有水印' },
    facts: {
      label: '练习纸参数',
      cell: '格子',
      grid: '格数',
      lines: '线条',
      margins: '页边距',
      gridValue: 'A4：{a4} · Letter：{letter}',
      gridCount: '{cols} × {rows} = {count}',
      rowsValue: 'A4：{a4} 行 · Letter：{letter} 行',
      linesValue: '{style} {line} · 辅助线 {guide}',
      linesValueNoGuides: '{style} {line}',
      marginsEven: '左右 {sides} mm · 上下 {top} mm',
      marginsUneven: '左右 {sides} mm · 上 {top} mm · 下 {bottom} mm',
    },
    purposeTitle: '这种练习纸有什么用',
    purpose: {
      tian: '田字格用一个虚线十字把每个格子分成四份。十字标出字的中心，也提示每一笔从哪里起、到哪里收，所以它是中国小学最常用的练字纸。',
      mi: '米字格在田字格的十字上加了两条对角线。对角线有助于写好撇、捺这样的斜笔，也有助于写好靠斜笔取得平衡的字，例如米、水、永。',
      fang: '方格只是一个空白的正方形，里面没有辅助线。适合已经能把笔画放准、想保持字的大小一致、又不需要线条提示的人。',
      jing: '井字格在三分之一和三分之二处画线，把格子分成九等份。它能帮助看清由三部分组成的字的比例，例如“树”或“意”。',
      huigong:
        '回宫格在每个格子中间画一个小方框。大多数字最密集的笔画都落在这个中宫里，所以它能练出紧凑、居中的字。',
      mihuigong:
        '米字回宫格把米字格的对角线和回宫格的内框结合在一起，是这套模板里辅助线最多的格子，适合仔细临摹字帖。',
      pinyin:
        '拼音田字格在每一行田字格上方加了一组四线三格。上面写带声调的拼音，下面写汉字，和小学一年级课本介绍生字的方式一样。',
      pinyinLines:
        '四线三格是书写拼音用的四条横线，和中国孩子学写拉丁字母用的一样。短字母写在中格；有上伸或下伸部分的字母会伸到上下两条线。',
      composition:
        '作文纸由一行行小方格组成，行与行之间留有空隙，每格写一个字或一个标点。页边的数字记录已写的格数。',
    },
    sizeAdvice: {
      large: '{cell} mm 的格子能容下每一笔，适合儿童和刚开始学习的几周。',
      medium: '{cell} mm 的格子既让字有空间，一页又能写不少字，适合熟悉基本笔画之后使用。',
      small: '{cell} mm 的格子接近日常手写的大小。在 16 mm 的格子里写稳之后，再换到这个尺寸。',
      composition: '{cell} mm 是学校作文纸的大小，用来写完整的文章。',
    },
    howToTitle: '怎样使用这张练习纸',
    steps: {
      print: {
        title: '按实际大小打印',
        text: '在打印窗口里选择“实际大小”或“100%”，不要选“适合页面”。这样每个格子的尺寸才和页面上写的一样。',
      },
      centre: {
        title: '从中心开始',
        text: '对准格子中心，让字占格子的四分之三左右。辅助线，或者方格的四边，可以帮你找到中心。',
      },
      smaller: {
        title: '逐步缩小',
        text: '笔画写稳以后，换小一号的格子：20、16、12 mm，最后是 9 mm 的作文纸。',
      },
    },
    tipsTitle: '书写提示',
    tips: {
      tian: '用十字的横线检查横画是否平直，用竖线让主竖画保持笔直、居中。',
      mi: '写撇和捺时顺着对角线走：如果笔画在中心穿过辅助线，字通常就显得平稳。',
      fang: '没有辅助线时，就看留白：让笔画之间的距离均匀，并在字的四周留出一圈窄窄的空白。',
      jing: '左中右结构的字，每一部分占一列；上中下结构的字，每一部分占一行。',
      huigong: '把字的主体写在内框里，只让长笔画伸向格子的边缘。',
      mihuigong: '先看着所有辅助线临摹一个范字，再只看内框重写一遍，检查比例是否不变。',
      pinyin: '先写带声调的拼音，再在下面写汉字。一边写一边读出音节，能把读音和字形联系起来。',
      pinyinLines: 'a、c、e 等短字母都写在中格里。声调符号写在字母上方的上格里。',
      composition: '每段第一行空两格，一般每个标点单独占一格，和学校作文的写法一样。',
    },
    faqTitle: '常见问题',
    faq: {
      size: {
        q: '该选多大的格子？',
        a: '儿童和刚开始学习的几周，选 20 mm。大多数成人学习者，选 16 mm。笔画写稳后，选 12 mm；写完整的文章，用 9 mm 的作文纸。',
      },
      print: {
        q: '怎样按准确的尺寸打印？',
        a: '打开 PDF，在打印窗口里选择“实际大小”或“100%”。想确认的话，在编辑器里打开校准尺：它会印出一条 50 mm 的线，用尺子量一下即可。',
      },
      paper: {
        q: '选 A4 还是 Letter？',
        a: '选打印机里装的纸。中国和大多数国家用 A4；美国、加拿大和部分拉丁美洲国家用 Letter。两种 PDF 的格子大小相同，页面放得下多少格就印多少格。',
      },
      classroom: {
        q: '可以为我的班级打印吗？',
        a: '可以。练习纸以 CC0 发布：无论是用于课堂教学、编入教材还是用于产品，想印多少就印多少，不需要署名。',
      },
    },
    kindFaq: {
      tian: {
        q: '田字格和米字格有什么区别？',
        a: '田字格只有穿过中心的十字。米字格多了两条对角线，有助于写斜笔。可以先用田字格；如果斜笔总是写歪，再换米字格。',
      },
      mi: {
        q: '什么时候米字格比田字格更合适？',
        a: '难点在斜笔的时候。对角线能显示撇和捺的角度，帮助写稳“人”“大”“文”这样的字。',
      },
      fang: {
        q: '初学者可以用方格吗？',
        a: '可以，但刚开始时辅助线帮助更大。很多人先用田字格，等不靠辅助线也能把笔画放准，再换方格。',
      },
      jing: {
        q: '什么是九宫格？',
        a: '同一种格子的另一个名字：横竖各两条线把格子分成九个小格，也就是“九宫”，所以也叫九宫格。',
      },
      huigong: {
        q: '为什么内框的边长是格子的一半？',
        a: '内框边长取格子边长的一半时，大多数字最密集的部分正好落在内框里。在编辑器中可以把比例调成 0.3 到 0.8。',
      },
      mihuigong: {
        q: '米字回宫格对初学者来说会不会太复杂？',
        a: '刚接触时也许会。它最适合一笔一笔地临摹范字。日常练习用田字格或米字格，看起来更轻松。',
      },
      pinyin: {
        q: '声调符号写在哪里？',
        a: '写在元音上方，也就是四线三格的上格。ü 上的声调写在两点上面，例如 lǜ。',
      },
      pinyinLines: {
        q: '哪些字母写在哪一格？',
        a: 'a、e、o、n 这样的短字母写在中格。b、d、h 这样有上伸部分的字母伸到第一条线；g、p、y 这样有下伸部分的字母伸到第四条线。',
      },
      composition: {
        q: '页边的数字是做什么用的？',
        a: '它统计格子数，让你不用手数就知道文章有多长。在编辑器中可以设置为每 100 格显示一次，或在每行末尾显示。',
      },
    },
    relatedTitle: '其他模板',
    seeAll: '查看全部模板',
  },
  howToPrint: {
    metaTitle: '如何按准确尺寸打印汉字练习纸 | Gézi',
    metaDescription:
      '以 100% 比例打印田字格和 Gézi 的其他练习纸，让每个格子尺寸准确，并用 50 mm 校准尺检查比例。',
    title: '如何按准确尺寸打印',
    intro:
      '只有在送到打印机的途中没有被缩放，16 mm 的格子才会真的是 16 mm。下面的步骤只需要一分钟，在任何浏览器里都适用。',
    sections: {
      pdf: {
        title: '打印 PDF，不要打印网页',
        text: '下载 PDF，或者使用编辑器里的“打印”按钮，它会在浏览器的查看器中打开 PDF。直接打印网页会改变比例，还会丢掉作为背景绘制的线条。',
      },
      scale: {
        title: '选择实际大小',
        text: '在打印窗口里找“实际大小”“100%”或“缩放：100”。不要选“适合页面”“缩小过大的页面”或“适合打印区域”，它们会把纸缩小几个百分点。',
      },
      ruler: {
        title: '用 50 mm 校准尺检查',
        text: '在编辑器里打开“页面”部分，开启校准尺。它会在下边距印出一条 50 mm 的线，每 10 mm 有一个刻度。量一下：家用打印机有半毫米以内的误差是正常的。',
      },
      paper: {
        title: '纸张要一致',
        text: '按打印机里的纸选择 A4 或 Letter。Letter 比 A4 宽一些、短一些；用错纸会被裁切或缩放。',
      },
      ink: {
        title: '节省墨水',
        text: '黑色样式用深灰色边框和浅灰色辅助线，比彩色更省墨，复印效果也好。',
      },
      smaller: {
        title: '如果格子还是偏小',
        text: '有些打印机驱动会自行缩放。在驱动的首选项里找到“无边距”或“适合页面”之类的选项，关掉后重新打印。',
      },
    },
  },
  about: {
    metaTitle: '关于 Gézi：免费开源的汉字练习纸 | Gézi',
    metaDescription:
      'Gézi 在浏览器里生成尺寸精确的矢量 PDF 汉字练习纸，无需注册，没有广告，也不追踪用户。',
    title: '关于 Gézi',
    sections: {
      what: {
        title: '这是什么',
        text: 'Gézi（格子）用来生成书写汉字的纸：田字格、米字格、方格、井字格、回宫格、四线三格和作文纸。你可以选择格子类型、格子大小、颜色和纸张，然后下载矢量 PDF。',
      },
      why: {
        title: '为什么做它',
        text: '找这类练习纸时，常常会遇到要求填写邮箱、限制页数，或在每张纸上印上自己标志的网站。Gézi 不做这些事：练习纸免费、精确到毫米，归你使用。',
      },
      privacy: {
        title: '隐私',
        text: '一切都在你的浏览器里运行。Gézi 没有账号、没有 Cookie、没有追踪器，你的练习纸数据不会离开你的设备。第一次访问之后，编辑器也能离线使用。',
      },
      open: {
        title: '开源',
        text: '代码采用 MIT 许可，托管在 GitHub 上。欢迎在那里以 issue 的形式报告问题和提出建议。',
      },
    },
    github: '在 GitHub 上查看代码',
    version: {
      title: '版本',
      text: '当前版本：Gézi {version}（构建 {commit}）。',
      changes: '查看各版本的更新内容',
    },
  },
  licenses: {
    metaTitle: '许可与致谢 | Gézi',
    metaDescription: 'Gézi 的代码、生成的练习纸以及所用字体的许可。',
    title: '许可与致谢',
    code: {
      title: '代码',
      text: 'Gézi 的源代码以 MIT 许可证发布。',
    },
    sheets: {
      title: '练习纸',
      text: '你生成的练习纸以 CC0 1.0 发布：归你所有，不需要署名，也可用于商业用途，例如课堂教学和教材。',
      strokesCaveat: '唯一的例外：笔顺图来自下方的文鼎数据，仍适用文鼎公众授权书。',
    },
    fonts: {
      title: '字体',
      intro:
        '这四款字体都由本站自己提供，不经过任何第三方，采用 SIL 开源字体许可证 1.1。练习纸用到的三款字体也会嵌入 PDF，嵌入时只包含每张练习纸用到的字符。',
      sourceSans:
        'Source Sans 3，Adobe 出品：界面和 PDF 的文字。许可证保留了“Source”这一名称，因此 PDF 中使用的裁剪版以 Gezi Sans 的名称提供。',
      notoSansSc: 'Noto Sans SC，Google 与 Adobe 出品：练习纸页眉中的汉字。',
      wenkai: '霞鹜文楷（LXGW WenKai），霞鹜出品：界面中的汉字。',
      wenkaiGb:
        '霞鹜文楷 GB（LXGW WenKai GB），霞鹜出品：书法练习纸上的范字，采用《通用规范汉字表》字形。许可证把原名保留给未经修改的字体，因此本站以 Gezi Model Kai 的名称提供。',
    },
    strokes: {
      title: '笔顺数据',
      text: '笔顺来自 David Chanin 的 hanzi-writer-data，它源自 Make Me a Hanzi 项目，而后者基于文鼎科技（Arphic Technology）的 AR PL KaitiM 字体。这些数据采用文鼎公众授权书（Arphic Public License），由本站原样提供，许可证文件随数据一并提供。只会下载练习纸上用到的字。不提供任何担保。',
      licenseLink: '阅读文鼎公众授权书',
    },
    software: {
      title: '软件',
      text: '本站使用 Astro、Preact、@preact/signals、Zod、@cantoo/pdf-lib 和 @cantoo/fontkit 构建，均采用 MIT 许可证。',
    },
    licenseLink: '阅读许可证',
  },
};

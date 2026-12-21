import type { SiteMessages } from './en';

export const ptBR: SiteMessages = {
  nav: {
    label: 'Principal',
    menu: 'Menu',
    editor: 'Editor',
    templates: 'Modelos',
    howToPrint: 'Como imprimir',
    about: 'Sobre',
    licenses: 'Licenças',
  },
  footer: {
    label: 'Site',
    tagline:
      'Gerador gratuito e de código aberto de papel para escrever chinês. Sem cadastro, sem anúncios, sem marca d’água.',
    github: 'Código no GitHub',
    version: 'Versão {version}',
    build: 'Build {id}',
  },
  breadcrumb: { label: 'Trilha' },
  editor: {
    appName: 'Gézi, gerador de papel para escrita chinesa',
  },
  families: {
    pinyin: 'Pinyin',
    composition: 'Composição',
  },
  gallery: {
    metaTitle: 'Modelos de papel quadriculado chinês: 田字格, 米字格, pinyin, PDF grátis | Gézi',
    metaDescription:
      'Quinze modelos grátis de papel para escrita chinesa: tian zi ge, mi zi ge, linhas de pinyin e papel de composição. PDF vetorial em A4 e Letter, sem cadastro.',
    title: 'Modelos de folha',
    intro:
      'Folhas prontas em PDF vetorial. Baixe direto ou abra no editor para mudar o tamanho, a cor e as linhas.',
    paper: 'Papel',
    filter: 'Tipo de grade',
    all: 'Todos',
    count: { one: '{count} modelo', other: '{count} modelos' },
    cells: { one: '{count} quadrado', other: '{count} quadrados' },
    rows: { one: '{count} linha', other: '{count} linhas' },
    meta: '{count} · {paper}',
    download: 'Baixar {name} em PDF {paper}',
  },
  template: {
    metaTitle: '{hanzi} {measure} ({pinyin}): PDF grátis para imprimir | Gézi',
    metaTitleNoMeasure: '{hanzi} ({pinyin}): PDF grátis para imprimir | Gézi',
    metaDescription:
      '{name}: {summary}. PDF vetorial grátis em A4 e Letter, com medida exata ao milímetro, sem cadastro e sem marca d’água.',
    eyebrow: 'Modelo gratuito · PDF vetorial',
    titleRest: '({pinyin}) {measure}: PDF grátis',
    titleRestNoMeasure: '({pinyin}): PDF grátis',
    measureCell: '{cell}\u00a0mm',
    measureCount: '{count}',
    figureAlt: 'Prévia da folha {name} em A4: {summary}',
    figcaption:
      'Prévia da folha A4. O PDF é vetorial: as linhas saem nítidas em qualquer impressora.',
    summaryCells: '{cols} × {rows} = {count} quadrados de {cell} mm',
    summaryLines: '{rows} linhas de pauta de pinyin com quatro linhas',
    downloadA4: 'Baixar A4',
    downloadLetter: 'Baixar Letter',
    customize: 'Personalizar no editor',
    otherColors: 'Outras cores',
    colorLink: 'Baixar em {style}, {paper}',
    trust: { signup: 'Sem cadastro', ads: 'Sem anúncios', watermark: 'Sem marca d’água' },
    facts: {
      label: 'Detalhes da folha',
      cell: 'Célula',
      grid: 'Grade',
      lines: 'Linhas',
      margins: 'Margens',
      gridValue: '{a4} no A4 · {letter} no Letter',
      gridCount: '{cols} × {rows} = {count}',
      rowsValue: '{a4} linhas no A4 · {letter} no Letter',
      linesValue: '{style} {line} · guias {guide}',
      linesValueNoGuides: '{style} {line}',
      marginsEven: '{sides} mm nas laterais · {top} mm no topo e na base',
      marginsUneven: '{sides} mm nas laterais · {top} mm no topo · {bottom} mm na base',
    },
    purposeTitle: 'Para que serve esta folha',
    purpose: {
      tian: 'O 田字格 divide cada quadrado em quatro com uma cruz tracejada. A cruz marca o centro do caractere e mostra onde cada traço começa e termina; por isso é o papel de treino mais usado nas escolas primárias da China.',
      mi: 'O 米字格 acrescenta as duas diagonais à cruz do 田字格. As diagonais ajudam nos traços inclinados, como 撇 e 捺, e nos caracteres cujo equilíbrio depende deles, como 米, 水 e 永.',
      fang: 'O 方格 é um quadrado simples, sem guias por dentro. Serve para quem já posiciona os traços com segurança e quer escrever num tamanho constante, sem linhas que sugiram o lugar de cada traço.',
      jing: 'O 井字格 divide o quadrado em nove partes iguais, com linhas a um terço e a dois terços. Ajuda a ver as proporções de caracteres formados por três partes, como 树 ou 意.',
      huigong:
        'O 回宫格 desenha um quadrado menor no meio de cada célula. A maioria dos caracteres concentra os traços mais densos nesse quadrado central, então ele treina um caractere compacto e bem centrado.',
      mihuigong:
        'O 米字回宫格 junta as diagonais do 米字格 e o quadrado interno do 回宫格. É a grade com mais guias do catálogo, útil para copiar modelos de caligrafia de perto.',
      pinyin:
        'O 拼音田字格 coloca uma pauta de pinyin com quatro linhas acima de cada fileira de 田字格. O pinyin, com os acentos de tom, vai em cima e o caractere embaixo, como os livros do primeiro ano na China apresentam as palavras novas.',
      pinyinLines:
        'O 四线三格 é a pauta de quatro linhas do pinyin, a mesma que as crianças chinesas usam para o alfabeto latino. As letras baixas ficam na faixa do meio; as que sobem ou descem chegam às linhas de fora.',
      composition:
        'O 作文纸 é o papel de composição: fileiras de quadrados pequenos com um espaço entre elas, um caractere ou sinal de pontuação por quadrado. O contador na margem acompanha o tamanho do texto.',
    },
    sizeAdvice: {
      large:
        'Com {cell} mm há espaço para todos os traços, o que funciona bem para crianças e para as primeiras semanas de estudo.',
      medium:
        'Com {cell} mm o caractere tem espaço e a página ainda comporta muitas palavras: um bom tamanho quando os traços básicos já são conhecidos.',
      small:
        'Com {cell} mm os caracteres ficam perto do tamanho da escrita do dia a dia. Passe para este tamanho quando os traços estiverem firmes em 16 mm.',
      composition:
        'Com {cell} mm este é o tamanho do papel de composição escolar, para escrever textos inteiros.',
    },
    howToTitle: 'Como usar esta folha',
    steps: {
      print: {
        title: 'Imprima em tamanho real',
        text: 'Na janela de impressão, escolha "Tamanho real" ou "100%", nunca "Ajustar à página". Assim os quadrados medem exatamente o que esta página diz.',
      },
      centre: {
        title: 'Comece pelo centro',
        text: 'Mire o centro do quadrado e deixe o caractere ocupar uns três quartos dele. As guias, ou as bordas no quadriculado simples, mostram onde fica o meio.',
      },
      smaller: {
        title: 'Diminua aos poucos',
        text: 'Quando os traços estiverem firmes, passe para uma célula menor: 20, depois 16, depois 12 mm e, por fim, o papel de composição de 9 mm.',
      },
    },
    tipsTitle: 'Dicas de escrita',
    tips: {
      tian: 'Use a linha horizontal da cruz para conferir se os traços horizontais estão nivelados, e a vertical para manter o traço vertical principal reto e centrado.',
      mi: 'Acompanhe uma diagonal ao escrever 撇 e 捺: se o traço cruza a guia no centro, o caractere costuma ficar equilibrado.',
      fang: 'Sem guias, olhe para o espaço em branco: mantenha iguais as distâncias entre os traços e deixe uma margem fina em volta do caractere nos quatro lados.',
      jing: 'Nos caracteres com três partes lado a lado, dê uma coluna da grade a cada parte; nos que têm partes empilhadas, dê uma fileira a cada uma.',
      huigong:
        'Escreva o núcleo do caractere dentro do quadrado interno e deixe só os traços longos avançarem para as bordas da célula.',
      mihuigong:
        'Copie primeiro um caractere modelo olhando todas as guias; depois escreva de novo olhando só o quadrado interno, para ver se as proporções se mantêm.',
      pinyin:
        'Escreva primeiro o pinyin, com os acentos de tom, e depois o caractere embaixo. Dizer a sílaba em voz alta enquanto escreve liga o som à forma.',
      pinyinLines:
        'Mantenha a, c, e e as outras letras baixas dentro da faixa do meio. Os acentos de tom vão logo acima das letras, na faixa de cima.',
      composition:
        'Recue a primeira linha de cada parágrafo em dois quadrados e dê a cada sinal de pontuação um quadrado só para ele, como nas redações escolares chinesas.',
    },
    faqTitle: 'Perguntas frequentes',
    faq: {
      size: {
        q: 'Qual tamanho de célula escolher?',
        a: 'Para crianças e para as primeiras semanas de estudo, 20 mm. Para a maioria dos adultos, 16 mm. Com os traços firmes, 12 mm; para escrever textos inteiros, o papel de composição de 9 mm.',
      },
      print: {
        q: 'Como imprimir no tamanho exato?',
        a: 'Abra o PDF e escolha "Tamanho real" ou "100%" na janela de impressão. Para conferir, ligue a régua de conferência no editor: ela imprime uma linha de 50 mm que você mede com uma régua.',
      },
      paper: {
        q: 'A4 ou Letter?',
        a: 'Escolha o papel que está na impressora. O A4 é o padrão no Brasil e na maioria dos países; o Letter é usado nos Estados Unidos, no Canadá e em parte da América Latina. Os dois PDFs têm o mesmo tamanho de célula e cabem quantos quadrados a página permitir.',
      },
      classroom: {
        q: 'Posso imprimir para a minha turma?',
        a: 'Pode. As folhas são liberadas em CC0: imprima quantas quiser, para uma turma, uma apostila ou um produto, sem precisar dar crédito.',
      },
    },
    kindFaq: {
      tian: {
        q: 'Qual a diferença entre 田字格 e 米字格?',
        a: 'O 田字格 tem só a cruz pelo centro. O 米字格 acrescenta as duas diagonais, que ajudam nos traços inclinados. Comece pelo 田字格; passe para o 米字格 se os traços diagonais continuarem saindo tortos.',
      },
      mi: {
        q: 'Quando o 米字格 é melhor que o 田字格?',
        a: 'Quando a dificuldade está nos traços inclinados. As diagonais mostram o ângulo de 撇 e 捺 e ajudam a equilibrar caracteres como 人, 大 e 文.',
      },
      fang: {
        q: 'O quadriculado simples serve para quem está começando?',
        a: 'Serve, mas as guias ajudam mais no começo. Muita gente começa no 田字格 e passa para o quadriculado simples quando já posiciona os traços sem ajuda.',
      },
      jing: {
        q: 'O que é 九宫格?',
        a: 'Outro nome para a mesma grade: as duas linhas em cada direção formam nove casas, 九宫, e por isso ela também se chama 九宫格.',
      },
      huigong: {
        q: 'Por que o quadrado interno tem metade do tamanho da célula?',
        a: 'Com o lado do quadrado interno na metade do lado da célula, a parte mais densa da maioria dos caracteres cabe dentro dele. No editor dá para mudar a proporção de 0,3 a 0,8.',
      },
      mihuigong: {
        q: 'O 米字回宫格 não tem linhas demais para quem está começando?',
        a: 'Num primeiro contato, talvez. Ele se destaca na cópia de um modelo traço a traço. Para o treino do dia a dia, o 田字格 ou o 米字格 cansam menos a vista.',
      },
      pinyin: {
        q: 'Onde vão os acentos de tom?',
        a: 'Em cima da vogal, na faixa superior das quatro linhas. No ü, o acento vai acima dos dois pontos, como em lǜ.',
      },
      pinyinLines: {
        q: 'Que letra vai em cada faixa?',
        a: 'Letras baixas como a, e, o e n ficam na faixa do meio. Letras que sobem, como b, d e h, chegam à linha de cima; as que descem, como g, p e y, chegam à de baixo.',
      },
      composition: {
        q: 'Para que serve o número na margem?',
        a: 'Ele conta os quadrados, para você saber o tamanho do texto sem contar à mão. No editor dá para mostrar a cada 100 quadrados ou no fim de cada linha.',
      },
    },
    relatedTitle: 'Outros modelos',
    seeAll: 'Ver todos os modelos',
  },
  howToPrint: {
    metaTitle: 'Como imprimir papel para escrita chinesa no tamanho exato | Gézi',
    metaDescription:
      'Imprima o 田字格 e as outras folhas do Gézi em 100% para cada quadrado medir o que deve, e confira a escala com a régua de 50 mm.',
    title: 'Como imprimir no tamanho exato',
    intro:
      'Um quadrado de 16 mm só mede 16 mm se nada mudar a escala da página no caminho até a impressora. Estes passos levam um minuto e funcionam em qualquer navegador.',
    sections: {
      pdf: {
        title: 'Imprima o PDF, não a página',
        text: 'Baixe o PDF, ou use o botão Imprimir do editor, que abre o PDF no visualizador do navegador. Imprimir a própria página da web mudaria a escala e perderia as linhas desenhadas como fundo.',
      },
      scale: {
        title: 'Escolha o tamanho real',
        text: 'Na janela de impressão, procure "Tamanho real", "100%" ou "Escala: 100". Evite "Ajustar à página", "Reduzir páginas grandes" e "Ajustar à área de impressão": eles encolhem a folha alguns por cento.',
      },
      ruler: {
        title: 'Confira com a régua de 50 mm',
        text: 'No editor, abra a seção Página e ligue a régua de conferência. Ela imprime na margem de baixo uma linha de 50 mm com uma marca a cada 10 mm. Meça: até meio milímetro de diferença é normal em impressoras domésticas.',
      },
      paper: {
        title: 'Use o papel certo',
        text: 'Escolha A4 ou Letter conforme o papel da impressora. O Letter é mais largo e mais curto que o A4; uma folha impressa no papel errado sai cortada ou em outra escala.',
      },
      ink: {
        title: 'Economize tinta',
        text: 'O estilo Preto usa contorno cinza-escuro e guias cinza-claro, que gastam menos tinta que as cores e saem bem na fotocópia.',
      },
      smaller: {
        title: 'Se os quadrados ainda saírem menores',
        text: 'Alguns drivers de impressora aplicam uma escala própria. Procure nas preferências do driver opções como "sem bordas" ou "ajustar à página", desligue e imprima de novo.',
      },
    },
  },
  about: {
    metaTitle: 'Sobre o Gézi: papel para escrita chinesa grátis e de código aberto | Gézi',
    metaDescription:
      'O Gézi gera papel exato em PDF vetorial para escrever caracteres chineses, no navegador, sem cadastro, sem anúncios e sem rastreamento.',
    title: 'Sobre o Gézi',
    sections: {
      what: {
        title: 'O que é',
        text: 'O Gézi (格子, "quadriculado") gera papel para escrever chinês: 田字格, 米字格, 方格, 井字格, 回宫格, linhas de pinyin e papel de composição. Você escolhe a grade, o tamanho da célula, as cores e a página, e baixa um PDF vetorial.',
      },
      why: {
        title: 'Por que existe',
        text: 'Procurar esse papel costuma levar a sites que pedem e-mail, limitam o número de páginas ou imprimem a própria marca em toda folha. O Gézi não faz nada disso: as folhas são grátis, exatas ao milímetro e suas para usar.',
      },
      privacy: {
        title: 'Privacidade',
        text: 'Tudo roda no seu navegador. O Gézi não tem contas, cookies nem rastreadores, e nenhum dado das suas folhas sai do seu aparelho. Depois da primeira visita, o editor também funciona offline.',
      },
      open: {
        title: 'Código aberto',
        text: 'O código tem licença MIT e fica no GitHub. Relatos de erro e sugestões são bem-vindos como issues lá.',
      },
    },
    github: 'Ver o código no GitHub',
    version: {
      title: 'Versão',
      text: 'Esta é a versão {version} do Gézi (build {commit}).',
      changes: 'Veja o que mudou em cada versão',
    },
  },
  licenses: {
    metaTitle: 'Licenças e créditos | Gézi',
    metaDescription:
      'Licenças do código do Gézi, das folhas que ele gera e das fontes que ele usa.',
    title: 'Licenças e créditos',
    code: {
      title: 'Código',
      text: 'O código-fonte do Gézi é liberado sob a Licença MIT.',
    },
    sheets: {
      title: 'Folhas',
      text: 'As folhas que você gera são liberadas em CC0 1.0: são suas, sem necessidade de crédito, inclusive para uso comercial em aulas e apostilas.',
      strokesCaveat:
        'Uma exceção: os desenhos da ordem dos traços vêm dos dados Arphic abaixo e continuam sob a Arphic Public License.',
    },
    fonts: {
      title: 'Fontes',
      intro:
        'As quatro fontes são servidas pelo próprio site, nunca por terceiros, sob a SIL Open Font License 1.1. As três usadas nas folhas também vão embutidas nos PDFs, só com os caracteres que cada folha usa.',
      sourceSans:
        'Source Sans 3, da Adobe: textos da interface e do PDF. Os cortes usados nos PDFs levam o nome Gezi Sans, porque a licença reserva o nome “Source”.',
      notoSansSc: 'Noto Sans SC, do Google e da Adobe: Hanzi do cabeçalho das folhas.',
      wenkai: 'LXGW WenKai, do LXGW: Hanzi da interface.',
      wenkaiGb:
        'LXGW WenKai GB, do LXGW: modelos das folhas de caligrafia, na forma padrão da China continental. Servida com o nome Gezi Model Kai, porque a licença reserva o nome original para a fonte sem modificação.',
    },
    strokes: {
      title: 'Dados da ordem dos traços',
      text: 'A ordem dos traços vem do hanzi-writer-data, de David Chanin, derivado do projeto Make Me a Hanzi, que parte das fontes AR PL KaitiM da Arphic Technology. Os dados são liberados sob a Arphic Public License e servidos sem alteração pelo próprio site, com o arquivo da licença ao lado. Só os caracteres da sua folha são baixados. Não há garantia.',
      licenseLink: 'Ler a Arphic Public License',
    },
    software: {
      title: 'Software',
      text: 'O site é feito com Astro, Preact, @preact/signals, Zod, @cantoo/pdf-lib e @cantoo/fontkit, todos sob a Licença MIT.',
    },
    licenseLink: 'Ler a licença',
  },
};

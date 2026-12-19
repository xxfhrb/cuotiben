(function (CTB) {
  const DAY = 24 * 3600 * 1000

  const SAMPLES = [
    {
      subject: '数学',
      type: '单选',
      errorType: '概念不清',
      knowledge: '二次函数 · 单调性',
      stem: '已知函数 f(x)=x²-2ax+3 在区间 [1, +∞) 上单调递增，则实数 a 的取值范围是（  ）',
      options: ['A. a ≤ 1', 'B. a < 1', 'C. a ≥ 1', 'D. a > 1'],
      myAnswer: 'C',
      answer: 'A',
      analysis: '二次函数开口向上，对称轴为 x=a，其单调递增区间是 [a, +∞)。要在 [1, +∞) 上单调递增，需要区间 [1, +∞) 包含在 [a, +∞) 内，即 a ≤ 1。',
      steps: ['写出对称轴 x = -(-2a)/(2×1) = a', '开口向上，所以增区间为 [a, +∞)', '令 [1, +∞) ⊆ [a, +∞)，得 a ≤ 1'],
      causeAnalysis: '把“在 [1,+∞) 上递增”误读成“对称轴必须在 x=1 右侧”，没有画草图确认区间包含关系。',
      suggestion: '遇到含参二次函数单调性问题，先画开口方向与对称轴的草图，再比较区间端点。',
      source: 'seed',
      daysAgo: 1,
      status: 'new',
      reviewCount: 0,
      correctCount: 0
    },
    {
      subject: '物理',
      type: '填空',
      errorType: '公式定理记错',
      knowledge: '自由落体 · 速度与位移',
      stem: '一个质量为 2 kg 的物体从 5 m 高处自由落下（g 取 10 m/s²，不计空气阻力），落地时的速度大小为 ____ m/s。',
      options: [],
      myAnswer: '20',
      answer: '10',
      analysis: '自由落体中 v² = 2gh，所以 v = √(2gh) = √(2×10×5) = √100 = 10 m/s。质量 2 kg 是干扰条件。',
      steps: ['确认运动为自由落体，初速度为 0', '选用 v² = 2gh（不需要质量）', '代入 g=10、h=5，得 v=10 m/s'],
      causeAnalysis: '把 v = gt 与 v² = 2gh 混用，又误把质量代入，导致数量级出错。',
      suggestion: '先写“已知—所求—公式”三步，再代入数据；检查每个量的单位是否统一。',
      source: 'seed',
      daysAgo: 2,
      status: 'review',
      reviewCount: 1,
      correctCount: 0
    },
    {
      subject: '英语',
      type: '单选',
      errorType: '审题失误',
      knowledge: '情态动词 · 一般疑问句回答',
      stem: '— Must I finish the report today?\n— No, you ____. You can hand it in tomorrow.',
      options: ["A. mustn't", "B. can't", 'C. needn\'t', "D. shouldn't"],
      myAnswer: 'A',
      answer: 'C',
      analysis: "Must I...? 的否定回答表示“不必”时用 needn't 或 don't have to；mustn't 表示“禁止”，语气过重且不合语境。",
      steps: ['识别句型：Must I...? 询问“是否必须”', '答语 No 表明“不必”', "needn't = don't have to，而 mustn't 表示禁止"],
      causeAnalysis: "只记住 must 的否定形式是 mustn't，没有结合答语语境判断语义。",
      suggestion: "整理情态动词的“否定回答”固定表达：Must I...? → No, you needn't / don't have to.",
      source: 'seed',
      daysAgo: 3,
      status: 'new',
      reviewCount: 0,
      correctCount: 0
    },
    {
      subject: '化学',
      type: '单选',
      errorType: '概念不清',
      knowledge: '物质分类 · 纯净物与混合物',
      stem: '下列物质中，属于纯净物的是（  ）',
      options: ['A. 洁净的空气', 'B. 冰水混合物', 'C. 生理盐水', 'D. 澄清石灰水'],
      myAnswer: 'A',
      answer: 'B',
      analysis: '纯净物只由一种物质组成。冰水混合物虽然状态不同，但都属于水这一种物质；空气、生理盐水、石灰水都含有多种物质，属于混合物。',
      steps: ['明确纯净物定义：只含一种物质', '逐项分析组成：空气含多种气体', '冰水混合物只含水，属于纯净物'],
      causeAnalysis: '“洁净”被误当作“纯净”，没有从物质组成种类去判断。',
      suggestion: '判断纯净物看“物质种类”而不是“外观是否干净”；牢记常见混合物：空气、溶液、合金。',
      source: 'seed',
      daysAgo: 5,
      status: 'mastered',
      reviewCount: 2,
      correctCount: 2
    },
    {
      subject: '语文',
      type: '解答',
      errorType: '表达不规范',
      knowledge: '诗句赏析 · 炼字与情感',
      stem: '阅读诗句“红军不怕远征难，万水千山只等闲”，简要分析“只等闲”的表达效果。',
      options: [],
      myAnswer: '说明红军不怕困难。',
      answer: '“只等闲”即“只当作平平常常的事”，把跨越万水千山的艰险轻描淡写，突出红军战士藐视困难、不畏艰险的革命乐观主义精神和豪迈气概。',
      analysis: '赏析题按“释义 + 手法/内容 + 情感/作用”三步作答。“只等闲”与“远征难”形成对照，越把困难看得平常，越能表现红军的英雄气概。',
      steps: ['解释词义：只等闲——只当作平常事', '结合诗句内容：万水千山的艰险被看得平常', '点明情感：革命乐观主义与豪迈气概'],
      causeAnalysis: '只概括了“不怕困难”的结论，缺少词义解释和诗句内容的支撑，答题要点不完整。',
      suggestion: '古诗赏析按“释义 + 内容 + 情感”模板分点作答，每一点都结合原句。',
      source: 'seed',
      daysAgo: 7,
      status: 'review',
      reviewCount: 1,
      correctCount: 1
    },
    {
      subject: '生物',
      type: '单选',
      errorType: '知识遗忘',
      knowledge: '细胞结构 · 能量转换器',
      stem: '植物细胞中，能把光能转变成化学能的结构是（  ）',
      options: ['A. 线粒体', 'B. 叶绿体', 'C. 液泡', 'D. 细胞核'],
      myAnswer: 'A',
      answer: 'B',
      analysis: '叶绿体是光合作用的场所，能把光能转变成化学能储存在有机物中；线粒体是呼吸作用的主要场所，把有机物中的化学能释放出来。',
      steps: ['区分能量转换器：叶绿体与线粒体', '叶绿体：光能 → 化学能', '线粒体：化学能 → 其他形式的能'],
      causeAnalysis: '把两种能量转换器的功能记混，考前缺少对比记忆。',
      suggestion: '用表格对比叶绿体与线粒体的分布、功能和能量转化方向。',
      source: 'seed',
      daysAgo: 9,
      status: 'new',
      reviewCount: 0,
      correctCount: 0
    }
  ]

  function buildSeedMistakes(spaceId, accountId, accountName) {
    const now = Date.now()
    return SAMPLES.map((item, index) => {
      const createdAt = now - item.daysAgo * DAY - 2 * 3600 * 1000
      return {
        id: 'seed_' + Date.now().toString(36) + index + Math.random().toString(36).slice(2, 7),
        spaceId,
        creatorId: accountId,
        creatorName: accountName,
        subject: item.subject,
        type: item.type,
        errorType: item.errorType,
        knowledge: item.knowledge,
        stem: item.stem,
        options: item.options.slice(),
        myAnswer: item.myAnswer,
        answer: item.answer,
        analysis: item.analysis,
        steps: item.steps.slice(),
        causeAnalysis: item.causeAnalysis,
        suggestion: item.suggestion,
        image: '',
        source: item.source,
        status: item.status,
        reviewCount: item.reviewCount,
        correctCount: item.correctCount,
        lastReviewedAt: item.reviewCount > 0 ? createdAt + DAY : 0,
        createdAt,
        updatedAt: createdAt
      }
    })
  }

  CTB.seed = { buildSeedMistakes }
})(window.CTB = window.CTB || {})

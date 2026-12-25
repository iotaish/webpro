"use strict";

const INITIAL_CLASSES = [
  {
    course: "キャリアデザイン１",
    day: "月",
    period: "1-2限",
    room: "1231",
    teacher: "",
    credits: 2,
    memo: "09:00-11:00 / １２号館３階教室兼実習室１（情工）"
  },
  {
    course: "データ通信",
    day: "火",
    period: "1-2限",
    room: "3212",
    teacher: "",
    credits: 2,
    memo: "09:00-11:00 / ３２１２演習室（情工 ※情報3年_インターネット）"
  },
  {
    course: "データサイエンス",
    day: "火",
    period: "6-7限",
    room: "3212",
    teacher: "",
    credits: 2,
    memo: "14:00-16:00 / ３２１２演習室（情工）"
  },
  {
    course: "アジャイルワーク１",
    day: "水",
    period: "5-8限",
    room: "7212, 7301",
    teacher: "",
    credits: 2,
    memo: "13:00-17:00 / ７２２演習室・７３１講義室（情工 ※情報_プログラミング演習１）"
  },
  {
    course: "微分積分",
    day: "木",
    period: "2-3限",
    room: "8108",
    teacher: "",
    credits: 2,
    memo: "10:00-12:00 / ８１０８講義室（情工_aクラス）"
  },
  {
    course: "Webプログラミング",
    day: "金",
    period: "3-4限",
    room: "7104",
    teacher: "須田 宇宙",
    credits: 2,
    memo: "11:00-13:00 / ７１０４演習室　新習志野（情工）"
  },
  {
    course: "教育原理",
    day: "土",
    period: "6-7限",
    room: "611",
    teacher: "",
    credits: 2,
    memo: "14:00-16:00 / ６１１講義室"
  }
];

const INITIAL_BACKLOG = [
  {
    title: "ゼルダの伝説 ティアーズ オブ ザ キングダム",
    type: "ゲーム",
    platform: "Switch",
    yearsStacked: 1,
    estimatedHours: 80,
    status: "進行中",
    memo: "メインストーリー中盤、空島の探索を進行中"
  },
  {
    title: "リーダブルコード",
    type: "書籍",
    platform: "技術書",
    yearsStacked: 2,
    estimatedHours: 8,
    status: "未着手",
    memo: "変数名・関数分割の設計指針を整理するために購入"
  },
  {
    title: "ELDEN RING",
    type: "ゲーム",
    platform: "PC(Steam)",
    yearsStacked: 2,
    estimatedHours: 100,
    status: "未着手",
    memo: "セール時に購入しまとまった休みに遊ぶ予定"
  },
  {
    title: "Webを支える技術",
    type: "書籍",
    platform: "技術書",
    yearsStacked: 1,
    estimatedHours: 12,
    status: "完了",
    memo: "HTTPメソッドとREST設計の基礎理解のため読了"
  },
  {
    title: "三体",
    type: "書籍",
    platform: "文庫",
    yearsStacked: 3,
    estimatedHours: 15,
    status: "断念",
    memo: "序盤の登場人物・用語の整理で止まったまま別作品へ移行"
  }
];

const INITIAL_AI_MODELS = [
  { provider: "OpenAI", modelName: "GPT-6.2 Astra", grade: "Frontier", inputPricePer1M: 8.0, outputPricePer1M: 40.0 },
  { provider: "OpenAI", modelName: "GPT-6.2 Sol", grade: "Standard", inputPricePer1M: 2.0, outputPricePer1M: 10.0 },
  { provider: "OpenAI", modelName: "GPT-6 Luna", grade: "Mini", inputPricePer1M: 0.1, outputPricePer1M: 0.5 },
  { provider: "Anthropic", modelName: "Claude Opus 5.5", grade: "Frontier", inputPricePer1M: 4.0, outputPricePer1M: 20.0 },
  { provider: "Anthropic", modelName: "Claude Sonnet 5.5", grade: "Standard", inputPricePer1M: 2.0, outputPricePer1M: 10.0 },
  { provider: "Anthropic", modelName: "Claude Haiku 5.5", grade: "Mini", inputPricePer1M: 0.1, outputPricePer1M: 0.5 },
  { provider: "Google", modelName: "Gemini 4 Carbon", grade: "Frontier", inputPricePer1M: 4.0, outputPricePer1M: 20.0 },
  { provider: "Google", modelName: "Gemini 4 Hydrogen", grade: "Standard", inputPricePer1M: 1.5, outputPricePer1M: 7.5 },
  { provider: "Google", modelName: "Gemini 3.8 Flash", grade: "Mini", inputPricePer1M: 0.75, outputPricePer1M: 3.75 },
  { provider: "Mistral", modelName: "Mistral Large 4", grade: "Frontier", inputPricePer1M: 1.36, outputPricePer1M: 4.18 },
  { provider: "Mistral", modelName: "Codestral", grade: "Standard", inputPricePer1M: 0.3, outputPricePer1M: 0.9 },
  { provider: "Mistral", modelName: "Mistral Small 4", grade: "Mini", inputPricePer1M: 0.15, outputPricePer1M: 0.6 },
  { provider: "Amazon", modelName: "Amazon Ergo", grade: "Frontier", inputPricePer1M: 1.0, outputPricePer1M: 3.0 },
  { provider: "Amazon", modelName: "Amazon Nova 2 Pro", grade: "Standard", inputPricePer1M: 1.25, outputPricePer1M: 10.0 },
  { provider: "Amazon", modelName: "Amazon Nova 2 Lite", grade: "Mini", inputPricePer1M: 0.3, outputPricePer1M: 2.5 },
  { provider: "NVIDIA", modelName: "Nemotron 3 Ultra", grade: "Frontier", inputPricePer1M: 0.5, outputPricePer1M: 2.2 },
  { provider: "NVIDIA", modelName: "Nemotron 3.5 Lightning", grade: "Mini", inputPricePer1M: 0.05, outputPricePer1M: 0.2 },
  { provider: "Sakana AI", modelName: "Fugu Ultra v2.0", grade: "Frontier", inputPricePer1M: 5.0, outputPricePer1M: 30.0 },
  { provider: "Sakana AI", modelName: "Sakana Namazu", grade: "Standard", inputPricePer1M: 1.9, outputPricePer1M: 6.0 },
  { provider: "DeepSeek", modelName: "DeepSeek V4 Pro", grade: "Frontier", inputPricePer1M: 1.32, outputPricePer1M: 3.96 },
  { provider: "DeepSeek", modelName: "DeepSeek V4.1 Flash", grade: "Mini", inputPricePer1M: 0.15, outputPricePer1M: 0.6 },
  { provider: "Qwen", modelName: "Qwen4-Max", grade: "Frontier", inputPricePer1M: 1.5, outputPricePer1M: 4.5 },
  { provider: "Qwen", modelName: "Qwen3.8-27B", grade: "Mini", inputPricePer1M: 0.15, outputPricePer1M: 1.88 },
  { provider: "Zhipu", modelName: "GLM-5.4", grade: "Frontier", inputPricePer1M: 1.4, outputPricePer1M: 4.4 },
  { provider: "Meta", modelName: "Muse Wonder", grade: "Frontier", inputPricePer1M: 4.0, outputPricePer1M: 20.0 },
  { provider: "Meta", modelName: "Muse Spark", grade: "Standard", inputPricePer1M: 1.25, outputPricePer1M: 4.25 },
  { provider: "Meta", modelName: "Muse Ember", grade: "Mini", inputPricePer1M: 0.1, outputPricePer1M: 0.5 },
  { provider: "Meta", modelName: "Llama 4 Maverick", grade: "Standard", inputPricePer1M: 0.2, outputPricePer1M: 0.8 }
];

const INITIAL_AI_AUDITS = [
  {
    serviceName: "ChatGPT Plus",
    modelId: 2,
    billingCycle: "月額",
    contractFeeUsd: 20,
    inputTokensM: 3.5,
    outputTokensM: 1.8,
    status: "継続中",
    memo: "日常の設計相談・コードレビューで活用"
  },
  {
    serviceName: "ChatGPT Pro 100",
    modelId: 1,
    billingCycle: "月額",
    contractFeeUsd: 100,
    inputTokensM: 4.0,
    outputTokensM: 2.0,
    status: "継続中",
    memo: "深い推論・調査や Codex による自律開発で活用"
  },
  {
    serviceName: "Claude Max",
    modelId: 4,
    billingCycle: "月額",
    contractFeeUsd: 100,
    inputTokensM: 6.0,
    outputTokensM: 2.2,
    status: "要見直し",
    memo: "高負荷コーディング利用、Pro へのダウングレード候補"
  },
  {
    serviceName: "Google AI Pro (年額)",
    modelId: 8,
    billingCycle: "年額",
    contractFeeUsd: 199.99,
    inputTokensM: 8.0,
    outputTokensM: 2.0,
    status: "継続中",
    memo: "年額プラン $199.99 を月額 $16.67 相当で正規化"
  },
  {
    serviceName: "Mistral Vibe Pro",
    modelId: 10,
    billingCycle: "月額",
    contractFeeUsd: 14.99,
    inputTokensM: 6.0,
    outputTokensM: 2.5,
    status: "継続中",
    memo: "EU 圏発の高速チャット・コード生成環境として併用"
  },
  {
    serviceName: "Amazon Bedrock (Amazon Ergo)",
    modelId: 13,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 9.0,
    outputTokensM: 3.0,
    status: "継続中",
    memo: "AWS re:Invent 発表のオープンウェイトモデルを API 検証"
  },
  {
    serviceName: "NVIDIA NIM (Nemotron 3 Ultra)",
    modelId: 16,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 14.0,
    outputTokensM: 4.0,
    status: "継続中",
    memo: "サーバーレス推論プロバイダ経由での大規模 MoE 検証"
  },
  {
    serviceName: "Sakana API (Namazu)",
    modelId: 19,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 5.0,
    outputTokensM: 1.5,
    status: "継続中",
    memo: "日本語特化エージェント・調査タスクの従量利用"
  },
  {
    serviceName: "DeepSeek API (V4 Pro)",
    modelId: 20,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 10.0,
    outputTokensM: 3.0,
    status: "継続中",
    memo: "定額なしのオープンウェイト系 API 従量利用"
  },
  {
    serviceName: "QwenCloud Standard",
    modelId: 22,
    billingCycle: "月額",
    contractFeeUsd: 18,
    inputTokensM: 8.0,
    outputTokensM: 2.0,
    status: "継続中",
    memo: "Alibaba Cloud のツール・エージェント向け定額プラン（月 80,000 クレジット）"
  },
  {
    serviceName: "GLM Coding Plan Lite",
    modelId: 24,
    billingCycle: "月額",
    contractFeeUsd: 18,
    inputTokensM: 6.0,
    outputTokensM: 2.5,
    status: "継続中",
    memo: "IDE・コーディングエージェント向け定額プラン"
  },
  {
    serviceName: "Meta Model API (Muse Spark)",
    modelId: 26,
    billingCycle: "従量のみ",
    contractFeeUsd: 0,
    inputTokensM: 6.0,
    outputTokensM: 2.0,
    status: "継続中",
    memo: "Meta Muse シリーズの標準 API 従量利用"
  },
  {
    serviceName: "Claude Pro",
    modelId: 5,
    billingCycle: "月額",
    contractFeeUsd: 20,
    inputTokensM: 1.5,
    outputTokensM: 0.4,
    status: "解約候補",
    memo: "利用頻度が低下しているため API 従量移行を検討"
  }
];

const AI_PLAN_CATALOG = [
  { provider: "OpenAI (ChatGPT)", plans: "Free ($0) / Go ($8) / Plus ($20) / Pro 100 ($100) / Pro 200 ($200) / Pro 500 ($500) / Business ($25)", apiNote: "API 従量課金あり" },
  { provider: "Anthropic (Claude)", plans: "Free ($0) / Pro ($20, 年額 $200) / Max ($100) / Ultra ($200) / Team ($20〜$25)", apiNote: "API 従量課金あり" },
  { provider: "Google (Google AI)", plans: "Free ($0) / Plus ($4.99〜$9.99) / Pro ($19.99, 年額 $199.99) / Ultra ($99.99・$199.99)", apiNote: "AI Studio / Vertex AI 従量あり" },
  { provider: "Mistral (Vibe)", plans: "Vibe Free ($0) / Vibe Pro ($14.99, 学生 $5.99) / Vibe Team ($24.99)", apiNote: "La Plateforme API 従量あり" },
  { provider: "Sakana AI (Fugu)", plans: "Sakana Chat Free ($0) / Fugu Standard ($20) / Pro ($100) / Max ($200)", apiNote: "Sakana API 従量あり" },
  { provider: "Zhipu (GLM)", plans: "Web Chat Free ($0) / GLM Coding Lite ($18) / Pro ($80) / Max ($168)", apiNote: "Z.ai API 従量あり" },
  { provider: "Qwen (Alibaba Cloud)", plans: "QwenWork Plus ($20)・Pro ($40) / QwenCloud Lite ($6)・Essential ($10)・Standard ($18)・Pro ($43) / Coding ($50)", apiNote: "Model Studio 従量あり" },
  { provider: "DeepSeek", plans: "Web・モバイルチャット Free ($0)（有料個人サブスクなし）", apiNote: "時間帯別ピーク/オフピーク API 従量" },
  { provider: "Amazon (Bedrock)", plans: "個人向け定額サブスクなし（AWS オンデマンド / Flex / Priority 従量）", apiNote: "Amazon Ergo / Nova 2 従量" },
  { provider: "NVIDIA", plans: "build.nvidia.com 試用枠 Free（本番 API はパートナー経由）", apiNote: "OpenRouter / DeepInfra 等で従量" },
  { provider: "Meta", plans: "Meta AI 無料チャット（個人向け定額サブスクなし）", apiNote: "Meta Model API (Muse) / オープンウェイト従量" }
];

module.exports = {
  INITIAL_CLASSES,
  INITIAL_BACKLOG,
  INITIAL_AI_MODELS,
  INITIAL_AI_AUDITS,
  AI_PLAN_CATALOG
};

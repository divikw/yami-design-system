# 撰写与改写

按[共用规则](../SKILL.md)核对事实、词条和展示空间。单个位置默认给一版首选。多个位置按触发条件、位置和语言对应。

## 界面文案

查找适用词条和[界面模板](../references/content/copy-patterns.md)，没有合适词条时按[品牌语气](../references/content/voice.md)起草。标题交代结果，说明补充必要条件，按钮说清下一步。连起来读，删去重复内容。英文按钮用 Title Case，错误和辅助说明用 sentence case。[语言格式](../references/content/casing-numerals.md)

- **搜索和库存**。分清当前筛选无结果、当前规格售罄和整件商品下架。错误提示说明要处理的字段或问题，以及可行的修正方法。
- **结账和付款**。购物车进入结账用 `checkout`，点击创建订单才用 `placeOrder`。[按钮词条](../references/copy/ui/buttons.i18n.json) 付款请求超时可写“We can’t confirm your payment yet.” 没有下一步操作时只陈述已知状态，不再追加操作建议。有订单查询入口时才引导查看订单。
- **免邮和售后**。同屏已给门槛时，进度优先写符合条件的商品还差多少。有硬性行数限制且标题已限定适用范围时，优先把规则和进度配成短句，例如 “Free shipping on $%{threshold}+” 和 “Spend $%{remaining} more”。仅在达到门槛即可免邮且两句同时可见时使用。运费未定时说明何时可知。只收到退款申请时不写成已退款，说明到账时间须有当前退款方式的依据。
- **表单和无障碍**。图标按钮的读屏名称描述当前可执行的动作。表单填入内容后仍能识别字段名称。索取个人信息时说明已确认的用途，标明选填项。

## 规范与专题

起草规范时先说明规则帮助顾客判断什么，再界定适用条件，用容易混淆的场景示范边界。[规范写作结构](../references/content/writing-standards.md)

已有专题方案时按商品、受众和页面任务撰写。生成 Topic Generator 正式提案且目标语言为英文或简中时，若项目已安装 `content-writing` 则交给该技能。其他语言可按方案直接撰写。

需要补充公开案例时按场景参考[结账文案](https://github.com/Vos91/agent-skills/blob/main/ecommerce-copywriting/references/checkout-copy.md)、[支付状态](https://github.com/jpoindexter/ux-flow-skills/blob/main/skills/flow-checkout/SKILL.md)、[界面审核](https://github.com/kinantid/skills/blob/main/skills/ux-writing/SKILL.md)、[结账透明度](https://shopify.dev/docs/apps/build/checkout/ux-for-checkout)和[表单标签](https://www.w3.org/WAI/tutorials/forms/labels/)。业务事实以 YAMI 为准。

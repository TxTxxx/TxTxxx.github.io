---
title: "CrossFormer：共享策略能兼容多种机器人，迁移收益有多强"
paper_title: "Scaling Cross-Embodied Learning: One Policy for Manipulation, Navigation, Locomotion and Aviation"
date: 2026-12-05
authors: "Ria Doshi、Homer Walke、Oier Mees、Sudeep Dasari、Sergey Levine"
institutions: "UC Berkeley、Carnegie Mellon University（论文署名机构）"
venue: "CoRL 2024 Oral · PMLR 270，2025 正式版"
summary: "用共享 Transformer 和四类动作头兼容单臂、双臂、导航与四足控制；真机结果支持异构数据共训，但不构成显著跨本体正迁移的证据。"
reading_time: "约 5 分钟"
paper_url: "https://raw.githubusercontent.com/mlresearch/v270/main/assets/doshi25a/doshi25a.pdf"
project_url: "https://crossformer-model.github.io/"
hero_image: "/images/paper-radar/2026-12-05-crossformer/shared-transformer-and-action-heads.png"
hero_alt: "CrossFormer Figure 2：不同观测序列进入共享 Transformer，读出 token 经四足、单臂、导航、双臂四类动作头输出。"
draft: false
---

<section class="deep-section" id="heterogeneous-control-question">
  <h2>共用一个策略，仍要尊重各机器人的接口</h2>
  <p>机械臂需要末端位姿，四足需要关节目标，导航机器人需要路点；强行统一成一种动作可能丢失控制所需的信息。CrossFormer 检验共享骨干能否同时容纳这些接口。本文由 Codex 整理，依据<a href="https://proceedings.mlr.press/v270/doshi25a.html">PMLR 正式论文</a>；<a href="https://proceedings.mlr.press/v270/">会议目录</a>与<a href="https://crossformer-model.github.io/">项目页</a>确认 CoRL 2024 Oral，论文集发表于 2025 年。</p>
  <p>共同一作 Doshi、Walke 与 Mees、Dasari、Levine 的相关记录包括 Octo；可从<a href="https://riadoshi.github.io/">作者研究页</a>和<a href="https://www.oiermees.com/">Mees 的论文记录</a>交叉核对。正文与摘要写 20 种训练本体，但 Figure 1 和项目页写 30，以下采用正文口径，不将两者混用。</p>
</section>

<section class="deep-section" id="shared-backbone-specific-heads">
  <h2>共享 Transformer，四类读出头保留不同动作空间</h2>
  <figure class="paper-figure">
    <a href="/images/paper-radar/2026-12-05-crossformer/shared-transformer-and-action-heads.png"><img src="/images/paper-radar/2026-12-05-crossformer/shared-transformer-and-action-heads.png" width="1660" height="455" style="height:auto" alt="Figure 2 完整架构：语言通过 FiLM 调节图像编码，图像和本体感知组成 token 序列；共享骨干右侧的 readout tokens 分别接四类动作头。" /></a>
    <figcaption>Figure 2，PDF 文件第 4 页。Ria Doshi、Homer Walke、Oier Mees、Sudeep Dasari、Sergey Levine，<a href="https://proceedings.mlr.press/v270/doshi25a.html">Scaling Cross-Embodied Learning: One Policy for Manipulation, Navigation, Locomotion and Aviation</a>，CoRL 2024，PMLR 270:496–512，2025 正式版。<a href="https://raw.githubusercontent.com/mlresearch/v270/main/assets/doshi25a/doshi25a.pdf#page=4">原 PDF 页</a>。依据<a href="https://proceedings.mlr.press/pmlr-license-agreement.html">PMLR 出版许可</a>按 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>署名使用；仅裁去图表外文字，未改动内容。点击打开高清图。</figcaption>
  </figure>
  <p>看右侧读出 token：同一个骨干输出分别进入单臂、双臂、导航和四足动作头，无须把关节角和路点手工对齐。左侧语言通过 FiLM 调节视觉编码，目标图像则与当前图像按通道拼接；缺失的观测类型用掩码处理。</p>
  <p>动作头以 L1 损失训练连续动作。双臂输出 100 步、14 维关节目标，四足输出单步、12 维关节目标。动作类型与分块长度仍由接口配置，骨干共享不等于所有机器人共用一个输出头，也不等于任意新本体无需适配。</p>
</section>

<section class="deep-section" id="data-and-comparison-budget">
  <h2>共训预算大，单机器人对照并未匹配参数量</h2>
  <p>训练使用约 90 万条轨迹，混合 OXE 单臂数据、DROID、7 千条 ALOHA 示教、60 小时导航、25 分钟四足专家数据及 200 条额外 Franka 示教。130M 模型训练 30 万步；目标数据集被人工提高采样权重，数据量大并不代表均匀抽样。</p>
  <p>单机器人基线只用对应目标数据，采用同类架构但缩小为 5M–95M 参数以减轻过拟合。因此差异同时涉及容量与数据量，不能完全归因于跨本体知识迁移。专用方法分别包括 Octo、OpenVLA、ACT、ViNT，四足缺少对应模仿学习基线。</p>
</section>

<section class="deep-section" id="task-results-and-denominators">
  <h2>逐任务看试验分母，避免把异类指标当统一成功率</h2>
  <figure class="paper-figure">
    <a href="/images/paper-radar/2026-12-05-crossformer/per-task-hardware-results-and-trial-counts.png"><img src="/images/paper-radar/2026-12-05-crossformer/per-task-hardware-results-and-trial-counts.png" width="1665" height="730" style="height:auto" alt="Table 3 完整表格，含任务、三组方法、括号内试验次数和平均行。ALOHA 拔笔帽 CrossFormer 0.80 (10)，单机器人 0.60 (10)；WidowX 放胡萝卜则为 0.33 对 0.67。" /></a>
    <figcaption>Table 3，PDF 文件第 17 页。Ria Doshi、Homer Walke、Oier Mees、Sudeep Dasari、Sergey Levine，<a href="https://proceedings.mlr.press/v270/doshi25a.html">Scaling Cross-Embodied Learning: One Policy for Manipulation, Navigation, Locomotion and Aviation</a>，CoRL 2024，PMLR 270:496–512，2025 正式版。<a href="https://raw.githubusercontent.com/mlresearch/v270/main/assets/doshi25a/doshi25a.pdf#page=17">原 PDF 页</a>。依据<a href="https://proceedings.mlr.press/pmlr-license-agreement.html">PMLR 出版许可</a>按 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>署名使用；仅裁去图表外文字，未改动内容。点击打开高清图。</figcaption>
  </figure>
  <p>先看 ALOHA：拔笔帽为 8/10，对照单机器人 6/10、ACT 7/10；切寿司为 6/10、4/10、3/10。收益并非逐任务成立：WidowX 放胡萝卜为 4/12，单机器人为 8/12；Franka 扫松果也未超过专用基线。</p>
  <p>导航数值是抵达子目标比例，每项地面导航仅两次、无人机仅三次；Go1 数值是 25 分钟行走奖励相对专家归一化。表中总体 0.73 混合不同指标，不能理解为所有任务统一计数的 73% 成功率。正文单机器人均值写 0.67，表中为 0.68，应保留此差异。</p>
</section>

<section class="deep-section" id="transfer-boundaries-and-reading-path">
  <h2>零样本无人机验证的是已有接口的迁用</h2>
  <p>Tello 未进入训练，但复用已有导航头，只输出二维路点并保持固定高度；导航还依赖预建拓扑地图、图搜索与子目标选择。这支持有限的新平台迁用，不能推及任意飞行动作或自主长时程规划。</p>
  <p>作者在结论中明确承认尚未显示显著正迁移；主要贡献是让异构控制共存并大体保持专用策略表现。<a href="https://github.com/rail-berkeley/crossformer">公开仓库</a>提供代码、130M 权重及训练入口，导读未做复现。原文建议按 Figure 2 → §3.1 与 Table 1 → Table 3 与 Appendix C → §5 阅读，依次核查接口、预算、分母和迁移边界。</p>
</section>

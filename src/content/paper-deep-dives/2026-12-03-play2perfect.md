---
title: "Play2Perfect：什么样的灵巧预训练能迁移到精密装配"
paper_title: "Play2Perfect: What Matters in Dexterous Play Pretraining for Precise Assembly?"
date: 2026-12-03
authors: "Tyler Ga Wei Lum、Kushal Kedia、C. Karen Liu、Jeannette Bohg"
institutions: "Stanford University · Cornell University（论文署名机构）"
venue: "CoRL 2026 Oral、Best Paper Finalist · 分析版本为 arXiv 2026-10-15 v4"
summary: "通过四组消融检验自由空间灵巧预训练，再用稀疏奖励适配接触装配；真机验证了迁移，但训练加速与完整装配成功率需要按预算和分母解读。"
reading_time: "约 5 分钟"
paper_url: "https://arxiv.org/pdf/2606.26428v4"
project_url: "https://play2perfect.github.io/"
hero_image: "/images/paper-radar/2026-12-03-play2perfect/play-pretraining-design-and-ablation.png"
hero_alt: "Play2Perfect 官方研究设计与消融组合图：上排说明物体、目标、轨迹、精度四项变量，下排给出各自的下游装配训练曲线。"
draft: false
---

<section class="deep-section" id="play-prior-and-assembly-adaptation">
  <h2>先掌握物体姿态控制，再学习接触过程</h2>
  <p>Play2Perfect 先在仿真中让机械臂与灵巧手抓取、旋转物体并到达随机目标姿态，再针对装配任务做强化学习微调。它系统检验哪些预训练设计能减少下游探索困难。本文由 Codex 整理，依据<a href="https://arxiv.org/abs/2606.26428v4">2026 年 10 月 15 日 v4</a>；<a href="https://iprl.stanford.edu/publications.html">实验室记录</a>标注 CoRL 2026 Oral、Best Paper Finalist。</p>
  <p>作者与论文署名机构见原文首页。Lum、Kedia 与两位导师还共同完成 RSS 2026 的 SimToolReal；Lum 此前参与 CoRL 2025 的 Human2Sim2Robot，研究连续性可由<a href="https://tylerlum.github.io/">作者论文列表</a>核查。</p>
  <p>预训练输入包括本体状态、物体当前与目标六维位姿、几何尺寸。微调环境从 CAD 的拆卸顺序反推装配步骤和稀疏接触目标；因此仍依赖任务结构与目标位姿。策略输出关节目标，真机用 FoundationPose 提供物体追踪，属于目标条件强化学习策略。</p>
</section>

<section class="deep-section" id="four-controlled-pretraining-choices">
  <h2>四组消融指向手内重定向与精细目标</h2>
  <figure class="paper-figure">
    <a href="/images/paper-radar/2026-12-03-play2perfect/play-pretraining-design-and-ablation.png"><img src="/images/paper-radar/2026-12-03-play2perfect/play-pretraining-design-and-ablation.png" width="3676" height="1660" style="height:auto" alt="官方组合图。上排对应 Figure 2 的四项研究设计，下排对应 Figure 6 的消融曲线：物体数量、平移或旋转目标、固定或随机轨迹、目标精度。保留四组坐标、图例与阴影区间，点击查看高清图。" /></a>
    <figcaption>作者官方组合图：上半对应 Figure 2，<a href="https://arxiv.org/pdf/2606.26428v4#page=3">PDF 文件第 3 页</a>；下半对应 Figure 6，<a href="https://arxiv.org/pdf/2606.26428v4#page=7">第 7 页</a>。Tyler Ga Wei Lum、Kushal Kedia、C. Karen Liu、Jeannette Bohg，<a href="https://arxiv.org/abs/2606.26428v4">Play2Perfect: What Matters in Dexterous Play Pretraining for Precise Assembly?</a>，2026-10-15 v4。由<a href="https://github.com/play2perfect/play2perfect.github.io/blob/9f1a1d16142abf3a19a2ff9847b0c7187453c264/static/videos/pretraining_ablations.pdf">官方项目原图</a>完整渲染，已与正文比对，无裁切或重绘；使用该项目仓库的 <a href="https://github.com/play2perfect/play2perfect.github.io/blob/9f1a1d16142abf3a19a2ff9847b0c7187453c264/LICENSE">MIT 许可</a>，完整声明见文末。</figcaption>
  </figure>
  <p>横轴是下游微调时间，纵轴是四项装配任务、三种子的平均仿真成功率。先看目标组：只训练平移的迁移很弱，旋转训练较好，完整六维目标更高；这支持手内重定向是有用先验。再看精度组：10 厘米阈值几乎不迁移，1 厘米明显更好，粗略搬动物体不足以支持紧配合装配。</p>
  <p>更多物体和在线随机轨迹也改善结果。各消融只改变指定预训练因素，下游配方保持一致；这些是所测任务上的受控证据，没有证明物体数增加在任意任务上都会带来同等收益。</p>
</section>

<section class="deep-section" id="finetuning-speed-and-total-budget">
  <h2>下游加速成立，七天预训练成本仍需计入</h2>
  <figure class="paper-figure">
    <a href="/images/paper-radar/2026-12-03-play2perfect/assembly-finetuning-learning-curves.png"><img src="/images/paper-radar/2026-12-03-play2perfect/assembly-finetuning-learning-curves.png" width="1653" height="506" style="height:auto" alt="Figure 4 的四任务学习曲线。蓝色为预训练后用稀疏奖励微调，橙色和灰色为从头训练的密集、稀疏奖励对照；横轴为 0 至 24 小时下游训练时间，纵轴为仿真成功率。" /></a>
    <figcaption>Figure 4，<a href="https://arxiv.org/pdf/2606.26428v4#page=6">PDF 文件第 6 页</a>。Tyler Ga Wei Lum、Kushal Kedia、C. Karen Liu、Jeannette Bohg，<a href="https://arxiv.org/abs/2606.26428v4">Play2Perfect: What Matters in Dexterous Play Pretraining for Precise Assembly?</a>，2026-10-15 v4。直接使用<a href="https://github.com/play2perfect/play2perfect.github.io/blob/9f1a1d16142abf3a19a2ff9847b0c7187453c264/static/videos/2a.png">官方项目高清 PNG</a>，与正文逐项比对，未修改；依据同仓库 MIT 许可，声明见文末。</figcaption>
  </figure>
  <p>四项曲线中，预训练后约 2–5 小时即可获得较高成功率，从头训练的两类奖励对照在 24 小时内几乎没有进展。同图各方法使用相同 GPU 类型、超参数、环境数与预算，比较相对明确。</p>
  <p>摘要的“33 倍”来自另一个便于抓取的简化插入任务，比较超过百小时与约四小时的下游训练，并非此图四任务的统一倍数。Appendix H 给出单张 RTX A6000 上七天预训练，每项下游策略训练一天；因此不能据此宣称从零总计算成本减少 33 倍。</p>
</section>

<section class="deep-section" id="hardware-results-and-generalization-limits">
  <h2>真机成功分母、部件尺度与外部感知决定适用范围</h2>
  <p><a href="https://arxiv.org/pdf/2606.26428v4#page=8">Table 1，PDF 文件第 8 页</a>使用 KUKA iiwa 与 Sharpa 手，无真机微调。0.5 毫米间隙插入成功 6/10 次，未做装配微调的 Play-only 在该条件全部失败；间隙是孔与零件的尺寸差，不是追踪误差。两步装配先成功 16/20 次，再在其中成功 12/16，完整任务为 12/20；拧腿完整成功为 5/10，不能把条件成功率 5/7 当作整体成功率。完成时间只统计成功回合。</p>
  <p>真机夹具固定，初始零件位置随机；梁零件放大三倍，桌腿加长三倍以便抓取与追踪。任务顺序、抓取区域和目标由外部提供，遮挡仍会破坏位姿估计，尚非完整自主装配系统。<a href="https://github.com/kushal2000/play2perfect">代码与权重</a>已公开；后续仓库的另一机器人配置使用独立权重，也不构成同权重跨本体迁移证据。阅读可按 Figure 2、6 → Figure 4、5 → Table 1 → Appendix H、M 核对设计、预算和部署条件。</p>
</section>

<details>
  <summary>官方项目图像的 MIT 许可声明</summary>
  <p>所用官方图像文件由 Play2Perfect 项目仓库随 MIT 许可分发。Copyright (c) 2026 play2perfect.</p>
  <p>Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:</p>
  <p>The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.</p>
  <p>THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</p>
</details>

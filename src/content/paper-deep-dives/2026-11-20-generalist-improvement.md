---
title: "多任务强化学习如何把 VLA 的收益迁移到新场景"
paper_title: "Reinforcement Learning Enables Scaling Generalist Robot Policy Improvement"
date: 2026-11-20
authors: "Michal Korniak、Marco Bagatella、Ralf Römer 等 24 位作者"
institutions: "ETH Zurich、MPI-IS、TUM、华沙大学、Nomagic、CMU、UC Berkeley、Microsoft、Amazon FAR、Physical Intelligence"
venue: "arXiv 预印本，在审"
summary: "比较三种 π₀.₅ 后训练方式，核查增加任务多样性后的泛化收益、额外交互预算，以及仿真实验的范围。"
reading_time: "约 4 分钟"
paper_url: "https://arxiv.org/pdf/2611.06905v1"
project_url: "https://lasgroup.github.io/generalist-improvement/"
hero_image: "/images/paper-radar/2026-11-20-generalist-improvement/shared-experience-policy-and-critic.png"
hero_alt: "多任务采集的轨迹汇入共享缓冲区，经三种策略或价值学习方式更新，再评测训练任务与未见场景、物体。"
draft: false
---

<section class="deep-section" id="shared-experience">
  <h2>共享任务经验，比较三种改进行为的方式</h2>
  <p>Codex 整理。本文研究一个通用 π₀.₅ 策略在多个任务上在线后训练，能否同时提高训练任务与未见任务的表现。团队包括 ETH、Berkeley、CMU 等实验室，指导作者 Andrew Wagenmaker 此前参与了 DSRL 的真机策略改进研究。当前论文是预印本，实验使用 MolmoSpaces 和 LIBERO 仿真。<a href="https://arxiv.org/abs/2611.06905v1">版本与作者</a> · <a href="https://arxiv.org/abs/2506.15799">团队此前的 DSRL 工作</a></p>
  <figure class="paper-figure">
    <a href="/images/paper-radar/2026-11-20-generalist-improvement/shared-experience-policy-and-critic.png"><img src="/images/paper-radar/2026-11-20-generalist-improvement/shared-experience-policy-and-critic.png" width="1730" height="765" style="height:auto" alt="左侧在多个任务采样动作并采集轨迹，中间将共享数据用于 FSFT、BoN 或 OGPO，右侧分别测试训练任务、未见场景与未见物体。" /></a>
    <figcaption>Figure 2，PDF 文件第 5 页。Korniak、Bagatella、Römer 等，《Reinforcement Learning Enables Scaling Generalist Robot Policy Improvement》，arXiv:2611.06905v1。裁出完整研究流程图，点击可看高清。<a href="https://arxiv.org/pdf/2611.06905v1#page=5">原 PDF</a> · <a href="https://arxiv.org/abs/2611.06905v1">版本与许可标注</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>
  </figure>
  <p>沿图左到右读，所有任务的交互轨迹都进入共享缓冲区。蓝色 FSFT 筛出成功经验来微调策略，橙色 BoN 学习价值函数并在执行时为候选动作排序，绿色 OGPO 同时训练价值函数与策略，使策略更容易提出高价值动作。右侧将训练任务与两种未见任务分别评测，避免用训练成功率代替泛化表现。<a href="https://arxiv.org/pdf/2611.06905v1#page=6">三种实现与目标</a></p>
</section>

<section class="deep-section" id="task-scaling">
  <h2>增加物体和场景后，价值方法出现泛化收益</h2>
  <p>主实验从一项训练任务扩大到 144 项，每档使用 k 个物体、每物体 k 个场景，并让较大集合包含较小集合。基础策略在这些训练集合上的平均成功率保持约 30%。最终每任务独立评测 32 回合，训练重复三个种子，图中给出均值与 95% 分层 bootstrap 置信区间。<a href="https://arxiv.org/pdf/2611.06905v1#page=7">任务设置</a> · <a href="https://arxiv.org/pdf/2611.06905v1#page=36">评测次数与区间</a></p>
  <figure class="paper-figure">
    <a href="/images/paper-radar/2026-11-20-generalist-improvement/task-scaling-held-out-performance.png"><img src="/images/paper-radar/2026-11-20-generalist-improvement/task-scaling-held-out-performance.png" width="1730" height="630" style="height:auto" alt="三幅曲线分别是训练任务、未见场景和未见物体成功率。横轴训练任务数为 1、4、16、64、144，绿色 OGPO 和橙色 BoN 的未见任务收益大于蓝色 FSFT，保留基础策略虚线与置信区间。" /></a>
    <figcaption>Figure 4，PDF 文件第 8 页。Korniak、Bagatella、Römer 等，《Reinforcement Learning Enables Scaling Generalist Robot Policy Improvement》，arXiv:2611.06905v1。裁出三幅完整曲线，点击可看高清。<a href="https://arxiv.org/pdf/2611.06905v1#page=8">原 PDF</a> · <a href="https://arxiv.org/abs/2611.06905v1">版本与许可标注</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>
  </figure>
  <p>先比较中、右两图与各自的基础策略虚线。OGPO 和 BoN 随任务数量增加获得更强的未见任务表现，作者报告未见场景最高提高 58 个百分点。左图的训练任务成绩没有同步上升。Figure 6 进一步控制多样性来源，相同任务数量下，增加不同物体与增加同一物体的场景会产生不同迁移，物体多样性在该对照中同时帮助新物体和新场景。<a href="https://arxiv.org/pdf/2611.06905v1#page=9">泛化结果与多样性对照</a></p>
</section>

<section class="deep-section" id="interaction-budget">
  <h2>曲线还包含交互预算和任务相关性的影响</h2>
  <p>每轮每任务采集 20 回合，通常做十轮。任务数增加也会增加总交互数，144 任务时 BoN 与 OGPO 又延长到十五轮，FSFT 保留十轮。各方法分别调参，FSFT 更新整个 VLA，OGPO 更新动作专家。因此主曲线展示的是一套可扩展训练配方，不能单凭曲线确定任务多样性的独立贡献。<a href="https://arxiv.org/pdf/2611.06905v1#page=35">Table 5 的预算和训练参数</a></p>
  <p>泛化也要求任务之间有可迁移结构。附录的 LIBERO 留出任务差异更大，后训练主要表现为程度不同的遗忘。作者选择了基础策略已有一定成功率的任务，尚无真机、多机器人或全身控制验证。代码当前提供 FSFT 与 BoN，OGPO 实现仍待发布。<a href="https://arxiv.org/pdf/2611.06905v1#page=12">实验局限</a> · <a href="https://github.com/lasgroup/generalist-improvement">公开实现范围</a></p>
  <p>可按 Figure 2、Figure 4、Figure 6、Table 5 的顺序读原文，依次核查共享经验的方式、留出任务收益、多样性来源和采集预算。复用实验时，先明确要迁移的是新场景外观、物体抓取方式，还是差异更大的任务技能，再决定训练任务如何采样。<a href="https://arxiv.org/pdf/2611.06905v1#page=9">任务多样性分析</a></p>
</section>

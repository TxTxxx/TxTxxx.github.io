---
title: "FlowDAgger 将人工纠正反演为采样噪声"
paper_title: "FlowDAgger: Human-in-the-Loop Adaptation of Generative Robot Policies in Latent Space"
date: 2026-11-19
authors: "Michael Murray、Daphne Chen、Simran Bagaria、Dean Fortier、Tess Hellebrekers、Galen Mullins、Harshavardhan Gajarla、Oier Mees、Maya Cakmak、Andrey Kolobov"
institutions: "Microsoft Research、Microsoft、华盛顿大学、苏黎世联邦理工学院"
venue: "CoRL 2026 主会"
summary: "训练观测条件的噪声策略，在保留基础模型参数的情况下吸收人工纠正，并检验真机效果与旧任务表现。"
reading_time: "约 4 分钟"
paper_url: "https://arxiv.org/pdf/2607.08877v1"
project_url: "https://microsoft.github.io/FlowDAgger/"
hero_image: ""
hero_alt: ""
draft: false
---

<section class="deep-section" id="action-inversion">
  <h2>把纠正动作转换为冻结策略的噪声输入</h2>
  <p>Codex 整理。FlowDAgger 针对生成式机器人策略部署后暴露的错误，训练一个小型网络为采样器提供初始噪声。基础策略收到当前观测和该噪声，生成动作块。操作者在执行中接管、给出纠正，系统再反向求解采样过程，寻找能复现纠正动作的噪声，把它变成小网络的监督目标。作者的公开项目页标明 CoRL 2026 主会，合作作者 Oier Mees 此前参与 Octo 与 Open X-Embodiment。<a href="https://microsoft.github.io/FlowDAgger/">作者与会议状态</a> · <a href="https://www.oiermees.com/">作者机器人学习工作记录</a></p>
  <p>方法入口是 Figure 1，PDF 文件第 2 页。先看上方执行路径，观测经过小型噪声策略，再进入冻结的基础策略。下方箭头将人工动作反演为噪声后，通过回归更新小网络。主文 §4.1 的实现逐步逆解 Euler 采样，每步做五次不动点迭代。若基础策略采样十步，一条纠正的反演需约 50 次速度场求值。<a href="https://arxiv.org/pdf/2607.08877v1#page=2">Figure 1 原图</a> · <a href="https://arxiv.org/pdf/2607.08877v1#page=4">反演公式与计算量</a></p>
  <p>训练维护两个缓冲区，一个存人工纠正的反演噪声，一个存自主成功轨迹对应的噪声。每批各取一半，让少量纠正持续得到训练，也保留已能完成的动作。对 Cosmos-Policy 这种同时生成动作、未来状态和值的 WAM，作者修改联合潜变量中的动作部分，再反演整个生成过程。主文的跨策略家族定量对照来自 MetaWorld。<a href="https://arxiv.org/pdf/2607.08877v1#page=5">WAM 接口与训练缓冲</a></p>
</section>

<section class="deep-section" id="real-robot-comparison">
  <h2>工具箱装填用十个干预回合提高成功率</h2>
  <p>关键真机证据在 Table 4，PDF 文件第 8 页。八项任务使用 FR3 Duo 和 Dual UR5e 两套平台，根据任务执行单臂或双臂操作，每种方法报告 30 次 rollout。读工具箱装填这一行，基础策略成功率为 0.13，全参数微调为 0.63，FlowDAgger 为 0.80，增加的干预数据是十个回合。五个回合的玻璃器皿堆叠由 0.26 升至 0.76。干预回合里可能包含多次连续纠正动作，人工操作成本还取决于接管时长。<a href="https://arxiv.org/pdf/2607.08877v1#page=8">Table 4 原表</a></p>
  <p>再横向看其余任务。按钮按压两种适配方法均为 0.73，叠积木时全参数微调为 0.90，FlowDAgger 为 0.86。真机表只列基础策略、全参数微调和 FlowDAgger。LoRA-DAgger、动作残差 DAgger 与 DSRL 的完整比较在仿真，其中人工纠正方法和自主强化学习使用的监督信号不同。主文对全参数微调的协议说明采用离线示范，对 FlowDAgger 则采用策略实际遇到的状态上的接管纠正。<a href="https://arxiv.org/pdf/2607.08877v1#page=6">基线与采样协议</a></p>
</section>

<section class="deep-section" id="retention-and-sources">
  <h2>冻结模型参数仍可能改变旧任务表现</h2>
  <p>Table 3 在 Hammer 上适配后测试五个旧任务，FlowDAgger 的平均成功率从基础策略的 0.96 降到 0.88，其中 Push 从 0.96 降到 0.56。选择不同采样噪声本身就能改变旧任务行为。§6 还说明，若纠正动作超出基础模型能表达的范围，反演只能找到近似行为，效果也受操作者纠正质量和覆盖范围影响。<a href="https://arxiv.org/pdf/2607.08877v1#page=8">旧任务结果与局限</a></p>
  <p>原文阅读顺序可按 Figure 1、§4.1、Table 4、Table 3，分别核对接口、反演代价、真机收益与行为保留。公开代码提供 π₀.₅ 和 GR00T 的参考实现，作者说明释放范围小于论文的完整实验。<a href="https://github.com/microsoft/FlowDAgger/blob/main/TRANSPARENCY.md">代码释放范围</a></p>
  <p>本导读采用文字与原图页码入口。arXiv:2607.08877v1 标注的是授予 arXiv 的非独占分发许可，已核查的官方项目页图片分支未提供独立重用许可。主分支代码的 MIT License 尚不足以确认另一分支论文图片的公开重用权，因此保留 Figure 1 和 Table 4 的原 PDF 入口。<a href="https://arxiv.org/abs/2607.08877v1">论文许可入口</a> · <a href="https://github.com/microsoft/FlowDAgger/tree/gh-pages">官方网页分支</a> · <a href="https://github.com/microsoft/FlowDAgger/blob/main/LICENSE">代码许可</a></p>
</section>

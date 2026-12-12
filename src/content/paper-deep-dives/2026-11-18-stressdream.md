---
title: "StressDream 用视频世界模型找出成功示范里的风险"
paper_title: "StressDream: Steering Video World Models for Robust Policy Evaluation and Improvement"
date: 2026-11-18
authors: "Junwon Seo、Sushant Veer、Ran Tian、Wenhao Ding、Apoorva Sharma、Karen Leung、Edward Schmerling、Marco Pavone、Andrea Bajcsy"
institutions: "卡内基梅隆大学、NVIDIA Research、华盛顿大学、斯坦福大学"
venue: "CoRL 2026 主会已接收"
summary: "用推理时的噪声优化搜索视频模型支持的失败结局，再用这些结局为 π₀.₅ 的示范重新分配训练权重。"
reading_time: "约 4 分钟"
paper_url: "https://arxiv.org/pdf/2606.00267v2"
project_url: "https://stressdream.github.io/"
hero_image: "/images/paper-radar/2026-11-18-stressdream/guided-noise-optimization.png"
hero_alt: "冻结的视频世界模型和视觉语言模型根据失败提示优化初始噪声，给出同一动作的不同预测结局。"
draft: false
---

<section class="deep-section" id="noise-steering">
  <h2>固定动作，用初始噪声搜索另一种结局</h2>
  <p>Codex 整理。抬起一袋咖啡豆再放下，真实示范里豆子可能一次也没洒，但仅凭这次成功，很难知道动作对放置高度或姿态有多敏感。StressDream 固定历史观测、动作序列和视频世界模型参数，用一条文字提示描述目标失败。视觉语言模型给生成视频打分，梯度用于调整扩散采样的初始噪声，使生成过程更容易找到符合提示的结局。<a href="https://arxiv.org/abs/2606.00267v2">版本、作者与会议状态</a> · <a href="https://cmu-intentlab.github.io/publications">CMU 实验室发表记录</a></p>
  <figure class="paper-figure">
    <a href="/images/paper-radar/2026-11-18-stressdream/guided-noise-optimization.png"><img src="/images/paper-radar/2026-11-18-stressdream/guided-noise-optimization.png" width="1682" height="975" style="height:auto" alt="上半部展示固定观测与动作，用视觉语言模型梯度更新初始噪声，橙色路径受高斯典型集约束。下半部并排展示两种操控动作与两种驾驶动作的默认和引导视频。" /></a>
    <figcaption>Figure 1，PDF 文件第 1 页。Seo、Veer、Tian、Ding、Sharma、Leung、Schmerling、Pavone、Bajcsy，《StressDream: Steering Video World Models for Robust Policy Evaluation and Improvement》，arXiv:2606.00267v2。裁出完整方法图，点击可看高清。<a href="https://arxiv.org/pdf/2606.00267v2#page=1">原 PDF</a> · <a href="https://arxiv.org/abs/2606.00267v2">版本与许可标注</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>
  </figure>
  <p>上半图的紫色箭头代表失败提示带来的梯度，橙色路径保留高维高斯噪声的典型统计特征，减少靠异常噪声抬高文本分数的情况。下半图左侧对照同一动作的默认采样和引导结果，再看另一条轨迹是否也出现洒落。两幅生成画面说明同一动作可对应不同预测，无法用来估计洒落在真机上有多常见。<a href="https://arxiv.org/html/2606.00267v2#S4">噪声优化与约束</a></p>
</section>

<section class="deep-section" id="weighted-policy-training">
  <h2>按预测失败重加权，真机成功率从 39% 到 71%</h2>
  <p>作者对比两组 π₀.₅-DROID 微调，每项任务都使用 40 条成功示范。等权组全部用权重 1.0，引导组把视频中找到失败的示范降到 0.1，其余保留 1.0。权重同时用于训练损失和数据采样。两组用现有示范训练，真机评测每组每项做 20 次。用于生成视频的 Ctrl-World 另用各任务 100 至 250 条遥操作轨迹适配，其中同时包含成功和失败。<a href="https://arxiv.org/pdf/2606.00267v2#page=8">微调与总体结果</a> · <a href="https://arxiv.org/pdf/2606.00267v2#page=37">世界模型数据预算</a></p>
  <figure class="paper-figure">
    <a href="/images/paper-radar/2026-11-18-stressdream/taskwise-finetuning-success.png"><img src="/images/paper-radar/2026-11-18-stressdream/taskwise-finetuning-success.png" width="1620" height="370" style="height:auto" alt="六项操控任务分别以灰柱表示等权微调、橙柱表示引导后重加权，纵轴为完整成功率，保留原图误差线。六项任务的橙柱均高于灰柱。" /></a>
    <figcaption>Figure 26，PDF 文件第 43 页。Seo、Veer、Tian、Ding、Sharma、Leung、Schmerling、Pavone、Bajcsy，《StressDream: Steering Video World Models for Robust Policy Evaluation and Improvement》，arXiv:2606.00267v2。裁出完整图表，点击可看高清。<a href="https://arxiv.org/pdf/2606.00267v2#page=43">原 PDF</a> · <a href="https://arxiv.org/abs/2606.00267v2">版本与许可标注</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>
  </figure>
  <p>按任务比较灰柱和橙柱，倒豆与开咖啡袋的差距尤其明显。图中的误差线应与每组每任务 20 次的评测规模一起看。该结果衡量整套重加权训练在同一操控设置里的收益，微调实验没有与等预算的随机采样筛选直接比较，也未报告跨机械臂结果。<a href="https://arxiv.org/pdf/2606.00267v2#page=8">§6.2 与 Figure 8</a></p>
</section>

<section class="deep-section" id="coverage-and-reading">
  <h2>检测召回受失败提示和视频模型覆盖限制</h2>
  <p>在另外一组 100 条已知失败轨迹上，引导生成的失败召回为 94%，随机采样取十条中的最佳结果为 71%，单次默认采样为 54%。这是已知失败集上的召回，不能据此推断在任意轨迹上会误报多少。提示需要先描述要检验的事件，模型也可能漏掉其训练数据很少覆盖的接触或形变。生成开销仍主要来自视频扩散。<a href="https://arxiv.org/pdf/2606.00267v2#page=7">失败检测协议</a> · <a href="https://arxiv.org/pdf/2606.00267v2#page=44">计算和模型覆盖限制</a></p>
  <p>先读 §4 的两个优化目标，再看 Figure 5 的召回和 Figure 26 的策略结果。两处分别回答“能否在视频里复现实际失败”和“据此调整训练权重能否改善真机操作”。用附录 Table 7 核对是否已有适配世界模型所需的失败轨迹，再决定实验能否复用到其他任务。<a href="https://arxiv.org/pdf/2606.00267v2#page=37">轨迹数量和任务定义</a></p>
</section>

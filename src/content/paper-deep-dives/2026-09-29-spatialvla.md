---
title: "SpatialVLA：三维编码与动作分箱分别解决什么"
paper_title: "SpatialVLA: Exploring Spatial Representations for Visual-Language-Action Model"
date: 2026-09-29
authors: "Delin Qu、Haoming Song、Qizhi Chen、Dong Wang、Yuanqi Yao、Xinyi Ye、Yan Ding、Zhigang Wang、Jiayuan Gu、Bin Zhao、Xuelong Li"
institutions: "上海人工智能实验室、复旦大学、上海交通大学、浙江大学、上海科技大学、西北工业大学"
venue: "RSS 2025 · 本文采用 arXiv v5（2025-05-19）"
summary: "从方法图与受控消融理解空间表征，并区分已有平台泛化和新平台微调。"
reading_time: "约 5 分钟"
paper_url: "https://arxiv.org/pdf/2501.15830v5"
project_url: "https://spatialvla.github.io/"
hero_image: ""
hero_alt: ""
draft: false
---

<section class="deep-section" id="problem">
  <span class="section-index">01 / PROBLEM</span>
  <h2>二维视觉特征之外，机器人还需要哪些空间信息？</h2>
  <p>SpatialVLA 同时改动观测编码和动作离散化：前者加入相机坐标系中的三维位置，后者让动作网格适应示范数据分布。它是行为克隆策略，不学习未来世界状态，也没有用世界模型做规划。</p>
  <p>本文由 Codex 整理，不代表个人已读或独立复现。采用 <a href="https://arxiv.org/abs/2501.15830">2025-05-19 的 arXiv v5</a>，作者与机构按该版首页记录；首发为 2025-01-27。<a href="https://www.roboticsproceedings.org/rss21/p011.html">RSS 2025 正式收录</a>的标题末词为 Models，arXiv 为 Model，是同一工作。团队纳入依据包含 RSS 接收与真机评测，而非机构名称。</p>
</section>

<section class="deep-section" id="method">
  <span class="section-index">02 / METHOD</span>
  <h2>三维观测、三个动作 token，以及迁移时重分箱</h2>
  <p>打开 <a href="https://arxiv.org/pdf/2501.15830v5#page=3">Figure 2（PDF 文件第 3 页）</a>，先看左侧 Ego3D，再看中间网格和右侧适配。左侧把 ZoeDepth 估计的深度结合相机内参反投影，经高频位置编码融入视觉特征，再输入 PaliGemma 2。这里免去的是机器人与相机之间的外参标定，不是免除相机内参和深度误差。</p>
  <p>七维动作被编码成平移、旋转、夹爪三个 token。平移改用球坐标，按各维动作统计拟合高斯分布并等概率分箱，再组合成三维网格；常见动作区域因此分得更细。迁移到新数据时重新估计分布、划分网格，并以三线性插值初始化对应空间嵌入，然后微调。新平台仍需示范提供这些统计与训练目标。</p>
  <p>主模型在 OXE 与 RH20T 的约 110 万条真实机器人轨迹上预训练。论文讨论的跨平台收益，包含大规模数据、预训练视觉语言模型和空间表示的共同作用，不能全部归给深度编码。</p>
</section>

<section class="deep-section" id="evidence">
  <span class="section-index">03 / EVIDENCE</span>
  <h2>先读受控消融，再看跨模型排名</h2>
  <p><a href="https://arxiv.org/pdf/2501.15830v5#page=9">Table IV（PDF 文件第 9 页）</a>仅用 Google Fractal 与 BridgeData V2 混合数据；各设置从头训练 120k 步、batch 128、8 张 A100。比较第 1 与第 8 行：去掉 Ego3D 后，Pick Coke 的 variant aggregation 成功率从 81.6% 降至 68.9%，但 visual matching 仅从 70.7% 变为 70.3%。这支持它对部分场景变化有帮助，不支持所有任务都同等依赖三维编码。</p>
  <p>同页 Table V 的 LoRA 对照中，加空间嵌入适配后 LIBERO-Spatial 从 83.6% 到 88.2%，Long 从 50.1% 到 55.5%。<a href="https://arxiv.org/pdf/2501.15830v5#page=8">Table III（第 8 页）</a>给出四套任务平均 78.1%，OpenVLA 为 76.5%；Long 仍只有 55.5%。应保留分任务结果，不能用均值掩盖长时程短板。</p>
</section>

<section class="deep-section" id="limits">
  <span class="section-index">04 / LIMITS</span>
  <h2>真机证据存在，但不等于陌生本体直接部署</h2>
  <p><a href="https://arxiv.org/pdf/2501.15830v5#page=7">Figure 5（第 7 页）</a>覆盖 WidowX 的七类任务，每类 11 次，共 77 次试验，包括背景、物体位置、运动干扰和语言指令变化。这是已有训练平台上的泛化；Franka 则采用微调。小样本真机柱状图不宜解释为稳定的跨场景显著优势。</p>
  <p>跨论文基线还混有不同数据、主干和训练预算，内部消融更适合判断组件作用。单目深度存在估计误差，动作网格依赖训练分布，长期历史建模仍弱。<a href="https://github.com/SpatialVLA/SpatialVLA">官方提供代码与权重入口</a>，但开放本身不保证公平复现。</p>
</section>

<section class="deep-section" id="reading">
  <span class="section-index">05 / READING</span>
  <h2>沿着图 2、表 IV、表 V 检查设计理由</h2>
  <p>建议花 25–35 分钟读第 3–5 页方法、第 7–9 页评测。重点问：效果来自更好的空间输入，还是更合理的动作表示？重分箱需要多少目标数据？若深度失真，哪些结果还能维持？</p>
  <p>本次已渲染并目视核对上述方法图、真机图与消融表，来源均为 Delin Qu 等的 <em>SpatialVLA: Exploring Spatial Representations for Visual-Language-Action Model</em>，arXiv v5。未转载图片：<a href="https://arxiv.org/abs/2501.15830">论文许可入口</a>仅指向 arXiv 非独占分发许可，<a href="https://spatialvla.github.io/">作者项目页</a>未明确图片重用条款；代码 MIT 许可不能自动覆盖论文图。上文保留准确图表号与原 PDF 页码入口。</p>
</section>

// 只保留「读者亲手改一个变量、看到非显然结果」的交互。虚构数据来自正文示例。
const root = document.querySelector('[data-demo]')
if (!root) throw new Error('demo root missing')
const stats = items => `<div class="stats">${items.map(([label, value]) =>
  `<div>${label}<strong>${value}</strong></div>`).join('')}</div>`
const versions = [[9, 1], [11, 3], [12, 5], [14, 7]] // 双方都推荐、仅模型推荐（虚构）

function counts() {
  root.innerHTML = `<div class="demo">
    <div class="caption">模拟数据 · 10 份提交合并重复后剩 8 人，推广费 600 元。拖动「以前出现过的人」看看每人成本怎么变。</div>
    <label class="demo-label" for="seen">以前出现过的人 <output></output></label>
    <input id="seen" type="range" min="0" max="7" value="0">
    <div aria-live="polite" aria-atomic="true"></div>
  </div>`
  const input = root.querySelector('input'), out = root.querySelector('output'), box = root.querySelector('[aria-live]')
  function update() {
    const seen = input.valueAsNumber, net = 8 - seen
    out.value = `${seen} 人`
    box.innerHTML = stats([
      ['净新增人数', net],
      ['每人平均成本', '¥' + (600 / net).toFixed(net >= 4 ? 0 : 1)],
    ]) + (seen === 0 ? '把以前出现过的人也算成新人，每人成本会立刻降一截——口径看起来一样，贵的是定义。'
      : `排除 ${seen} 位以前出现过的人后，只剩 ${net} 位净新增。`)
  }
  input.addEventListener('input', update); update()
}

function orders() {
  root.innerHTML = `<div class="demo">
    <div class="caption">StatPick · 模拟订单（元）。关掉最后两笔团购，看均值与中位数谁先动。</div>
    <label class="check-label"><input type="checkbox" checked> 包含两笔团购（5200、6800）</label>
    <div aria-live="polite" aria-atomic="true"></div>
  </div>`
  const box = root.querySelector('input'), out = root.querySelector('[aria-live]')
  function update() {
    const orders = [180, 199, 220, 240, 260, 280, 300, 350, ...(box.checked ? [5200, 6800] : [])]
    const half = orders.length / 2
    const mean = orders.reduce((s, x) => s + x, 0) / orders.length
    const median = orders.length % 2 ? orders[(orders.length - 1) / 2] : (orders[half - 1] + orders[half]) / 2
    out.innerHTML = stats([['订单数', orders.length], ['均值', '¥' + mean.toFixed(1)], ['中位数', '¥' + median]])
      + (box.checked ? '团购把均值拉高了，中位数几乎没动。报「平时一单」时先说清要描述谁。' : '去掉团购后均值和中位数靠拢。问题只换了几个字，合适的答案就变了。')
  }
  box.addEventListener('change', update); update()
}

function threshold() {
  root.innerHTML = `<div class="demo">
    <div class="caption">虚构示例 · 仅演示取舍（五档，取案例正文的三份虚构申请）。拖门槛试试：漏掉与待核实之间的交换。</div>
    <label class="demo-label" for="cut">门槛：从第几档起约谈 <output></output></label>
    <input id="cut" type="range" min="1" max="5" value="3">
    <div aria-live="polite" aria-atomic="true"></div>
  </div>`
  const input = root.querySelector('input'), out = root.querySelector('output'), box = root.querySelector('[aria-live]')
  // [人工档, 模型档] 虚构三份，见案例正文表格
  const samples = [[5, 4], [4, 3], [2, 3]]
  function update() {
    const cut = input.valueAsNumber
    out.value = `第 ${cut} 档起约谈`
    const rows = samples.map(([h, m]) => {
      const hIn = h >= cut, mIn = m >= cut
      const tag = hIn && mIn ? '都约' : !hIn && !mIn ? '都不约' : hIn ? '漏掉一次' : '多推荐'
      return `<div><span>人工 ${h} → 模型 ${m}</span><b>${tag}</b></div>`
    }).join('')
    const missed = samples.filter(([h, m]) => h >= cut && m < cut).length
    box.innerHTML = `<div class="ranges">${rows}</div>` + stats([['漏掉人数', missed], ['名单变化', missed ? '门槛附近一档就能改掉安排' : '本组没人被改掉']])
      + '门槛左移，漏人减少，但名单里不符合人工标准的会跟着变多。'
  }
  input.addEventListener('input', update); update()
}

function capacity() {
  root.innerHTML = `<div class="demo capacity">
    <div class="caption">虚构示例 · 人工推荐 15 份，每份读 6 分钟</div>
    <label for="limit">今天最多看几份？ <output for="limit"></output></label>
    <input id="limit" type="range" min="1" max="21" value="10">
    <div class="legend">双方都推荐的份数 · 灰色部分随顺序变化</div>
    <div class="ranges"></div>
    <div class="result" aria-live="polite"></div>
  </div>`
  const limit = root.querySelector('input')
  function update() {
    const slots = limit.valueAsNumber
    root.querySelector('output').value = slots + ' 份 / ' + slots * 6 + ' 分钟'
    root.querySelector('.ranges').innerHTML = versions.map(([hit, extra], i) => {
      const read = Math.min(slots, hit + extra)
      const low = Math.max(0, read - extra)
      const high = Math.min(read, hit)
      const range = low === high ? low : low + '–' + high
      return `<div><span>第${'一二三四'[i]}版</span>
        <span class="track" aria-hidden="true"><i style="width:${100 * low / 15}%"></i><i style="width:${100 * (high - low) / 15}%"></i></span>
        <b>${range} 份</b></div>`
    }).join('')
    const [hit, extra] = versions.at(-1)
    const remaining = hit + extra - slots
    root.querySelector('.result').textContent = remaining
      ? `第四版还剩 ${remaining} 份没读。按不同顺序阅读，你会看到双方都推荐的申请最少 ${Math.max(0, slots - extra)} 份，最多 ${Math.min(slots, hit)} 份。`
      : '四版的推荐名单都能看完，顺序不再影响结果。第四版比第一版多用 66 分钟，净多找到 5 份。'
  }
  limit.addEventListener('input', update); update()
}

;({ counts, orders, threshold, capacity })[root.dataset.demo]?.()

const slider = root.querySelector('input[type=range]')
if (slider) {
  const paint = () => {
    const fraction = (slider.valueAsNumber - Number(slider.min)) / (slider.max - slider.min)
    slider.style.setProperty('--value', fraction * 100 + '%')
  }
  slider.addEventListener('input', paint)
  paint()
}

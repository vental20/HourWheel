// 生成多尺寸 Windows 图标（icon.ico）
const fs = require('fs');
const path = require('path');
const pngToIco = require('png-to-ico').default || require('png-to-ico');

// 用 Electron 自带的图片处理能力缩放会更复杂，这里用纯 JS 的方式：
// png-to-ico 要求输入 256px 以内的 PNG，我们先用 sharp？不引入重依赖，
// 改用 Windows 自带 .NET 缩放（由 build-icon.ps1 完成），此脚本只做合成。

const sizesDir = path.join(__dirname, 'assets', 'icon-sizes');
const files = fs.readdirSync(sizesDir)
  .filter(f => f.endsWith('.png'))
  .map(f => path.join(sizesDir, f));

pngToIco(files)
  .then(buf => {
    fs.writeFileSync(path.join(__dirname, 'assets', 'icon.ico'), buf);
    console.log('icon.ico 生成成功');
  })
  .catch(err => {
    console.error('生成失败:', err);
    process.exit(1);
  });

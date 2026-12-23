// Render a gallery card with the product's own vector artwork and typography.
export async function captureCover(page) {
  await page.evaluate(() => {
    const card = document.createElement('section')
    card.id = 'gallery-card'
    const style = document.createElement('style')
    style.textContent = [
      '#gallery-card{position:fixed;inset:0;z-index:99;width:1200px;height:800px;overflow:hidden;display:flex;flex-direction:column;justify-content:center;padding:84px;background:radial-gradient(ellipse at 78% 52%,#193935 0,transparent 55%),#0b1018}',
      '#gallery-card .brand{font-size:56px;letter-spacing:-2px;gap:17px}',
      '#gallery-card .brand svg{width:64px;height:70px}',
      '#gallery-card .art{position:absolute;right:-58px;top:175px;width:686px}',
      '#gallery-card h1{font-size:83px;line-height:1.06;margin:66px 0 44px;z-index:1}',
      '#gallery-card p{font-size:26px;line-height:1.5;color:#b3c4d8;width:490px}',
    ].join('\n')
    const subtitle = document.createElement('p')
    subtitle.textContent =
      'Local AI redaction for logs, API responses and screenshots.'
    card.append(
      style,
      ...['.brand', '.art', 'h1'].map((s) =>
        document.querySelector(s).cloneNode(true),
      ),
      subtitle,
    )
    document.body.append(card)
  })
  try {
    await page
      .locator('#gallery-card')
      .screenshot({ path: 'docs/screenshots/cover.png' })
  } finally {
    await page.locator('#gallery-card').evaluate((node) => node.remove())
  }
}

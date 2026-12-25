document.addEventListener('DOMContentLoaded', () => {
  const { apiFetch, formatMoney, showToast, refreshCartBadge, renderNavbar, renderFooter } = window.AselfApp;

  renderNavbar('customize');
  renderFooter();

  const canvas = document.getElementById('tshirt-canvas');
  const ctx = canvas.getContext('2d');

  const studio = {
    side: 'front',
    color: '#111111',
    size: 'L',
    front: [],
    back: [],
    selectedId: null,
    dragging: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    imageCache: new Map()
  };

  function getCurrentElements() {
    return studio[studio.side];
  }

  function calculatePrice() {
    const hasFront = studio.front.length > 0;
    const hasBack = studio.back.length > 0;
    const imageCount = [...studio.front, ...studio.back].filter((e) => e.type === 'image').length;
    const total = 34 + (hasFront ? 5 : 0) + (hasBack ? 5 : 0) + imageCount * 2;
    document.getElementById('studio-price').textContent = formatMoney(total);
    return total;
  }

  function adjustColor(hex, amount) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
    const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function drawTshirtSilhouette(targetCtx, color, side, showGuide = true) {
    const w = targetCtx.canvas.width;
    const h = targetCtx.canvas.height;
    targetCtx.clearRect(0, 0, w, h);

    // Subtle studio shadow
    targetCtx.save();
    targetCtx.shadowColor = 'rgba(17,17,17,0.12)';
    targetCtx.shadowBlur = 24;
    targetCtx.shadowOffsetY = 12;

    targetCtx.beginPath();
    // Left sleeve -> shoulder -> collar -> right shoulder -> right sleeve -> hem
    targetCtx.moveTo(155, 68);
    if (side === 'front') {
      // Deeper front crew neck
      targetCtx.quadraticCurveTo(260, 128, 365, 68);
    } else {
      // Higher back collar
      targetCtx.quadraticCurveTo(260, 88, 365, 68);
    }
    targetCtx.lineTo(485, 138);
    targetCtx.lineTo(445, 245);
    targetCtx.lineTo(392, 218);
    targetCtx.lineTo(392, 535);
    targetCtx.lineTo(128, 535);
    targetCtx.lineTo(128, 218);
    targetCtx.lineTo(75, 245);
    targetCtx.lineTo(35, 138);
    targetCtx.closePath();

    targetCtx.fillStyle = color;
    targetCtx.fill();
    targetCtx.restore();

    // Outline & rib collar detail
    targetCtx.strokeStyle = color.toLowerCase() === '#ffffff' ? '#D6C7B2' : adjustColor(color, -22);
    targetCtx.lineWidth = 2;
    targetCtx.stroke();

    // Collar rib band
    targetCtx.beginPath();
    targetCtx.moveTo(158, 72);
    if (side === 'front') {
      targetCtx.quadraticCurveTo(260, 138, 362, 72);
    } else {
      targetCtx.quadraticCurveTo(260, 96, 362, 72);
    }
    targetCtx.strokeStyle = adjustColor(color, color.toLowerCase() === '#111111' ? 28 : -25);
    targetCtx.lineWidth = 4;
    targetCtx.stroke();

    if (showGuide) {
      targetCtx.save();
      targetCtx.setLineDash([5, 5]);
      targetCtx.strokeStyle = color.toLowerCase() === '#111111' ? 'rgba(234,227,213,0.35)' : 'rgba(17,17,17,0.22)';
      targetCtx.lineWidth = 1.2;
      targetCtx.strokeRect(160, 145, 200, 290);
      targetCtx.restore();
    }
  }

  function getElementBounds(el) {
    if (el.type === 'text') {
      const fontSize = Math.round(28 * (el.scale / 100));
      ctx.font = `700 ${fontSize}px ${el.font}`;
      const metrics = ctx.measureText(el.text);
      const width = metrics.width;
      const height = fontSize * 1.1;
      return { x: el.x - width / 2, y: el.y - height / 2, width, height };
    }
    const width = el.baseWidth * (el.scale / 100);
    const height = el.baseHeight * (el.scale / 100);
    return { x: el.x - width / 2, y: el.y - height / 2, width, height };
  }

  function renderSide(targetCtx, side, showGuide = true) {
    drawTshirtSilhouette(targetCtx, studio.color, side, showGuide);
    const elements = studio[side];

    for (const el of elements) {
      targetCtx.save();
      if (el.type === 'text') {
        const fontSize = Math.round(28 * (el.scale / 100));
        targetCtx.font = `700 ${fontSize}px ${el.font}`;
        targetCtx.fillStyle = el.color;
        targetCtx.textAlign = 'center';
        targetCtx.textBaseline = 'middle';
        targetCtx.fillText(el.text, el.x, el.y);
      } else if (el.type === 'image') {
        const img = studio.imageCache.get(el.src);
        if (img && img.complete) {
          const w = el.baseWidth * (el.scale / 100);
          const h = el.baseHeight * (el.scale / 100);
          targetCtx.drawImage(img, el.x - w / 2, el.y - h / 2, w, h);
        }
      }

      if (showGuide && el.id === studio.selectedId && side === studio.side) {
        const b = getElementBounds(el);
        targetCtx.strokeStyle = '#D6C7B2';
        targetCtx.lineWidth = 1.5;
        targetCtx.setLineDash([4, 3]);
        targetCtx.strokeRect(b.x - 6, b.y - 6, b.width + 12, b.height + 12);
      }
      targetCtx.restore();
    }
  }

  function render() {
    renderSide(ctx, studio.side, true);
    updateInspector();
    calculatePrice();
  }

  function exportSidePreview(side) {
    if (studio[side].length === 0) return '';
    const off = document.createElement('canvas');
    off.width = canvas.width;
    off.height = canvas.height;
    const offCtx = off.getContext('2d');
    renderSide(offCtx, side, false);
    return off.toDataURL('image/png');
  }

  function updateInspector() {
    const els = getCurrentElements();
    const selected = els.find((e) => e.id === studio.selectedId);
    const emptyMsg = document.getElementById('inspector-empty');
    const activeBox = document.getElementById('inspector-active');
    const removeBtn = document.getElementById('remove-selected-btn');
    const scaleInput = document.getElementById('element-scale');
    const scaleVal = document.getElementById('scale-val');
    const layersList = document.getElementById('layers-list');

    if (els.length === 0) {
      emptyMsg.classList.remove('hidden');
      activeBox.classList.add('hidden');
      removeBtn.classList.add('hidden');
      return;
    }

    emptyMsg.classList.add('hidden');
    activeBox.classList.remove('hidden');

    if (selected) {
      removeBtn.classList.remove('hidden');
      scaleInput.disabled = false;
      scaleInput.value = selected.scale;
      scaleVal.textContent = `${selected.scale}%`;
    } else {
      removeBtn.classList.add('hidden');
      scaleInput.disabled = true;
    }

    layersList.innerHTML = els.map((el) => `
      <div class="flex items-center justify-between px-3 py-2 rounded-lg text-xs ${el.id === studio.selectedId ? 'bg-[#EAE3D5] font-semibold' : 'bg-[#FAF8F5]'}">
        <button type="button" data-pick-layer="${el.id}" class="text-left truncate flex-1">
          ${el.type === 'text' ? `T: ${el.text}` : `Image: ${el.name || 'Artwork'}`}
        </button>
        <button type="button" data-del-layer="${el.id}" class="text-red-700 ml-2 hover:underline">Delete</button>
      </div>
    `).join('');

    layersList.querySelectorAll('[data-pick-layer]').forEach((b) => {
      b.addEventListener('click', () => {
        studio.selectedId = b.dataset.pickLayer;
        render();
      });
    });

    layersList.querySelectorAll('[data-del-layer]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.delLayer;
        studio[studio.side] = studio[studio.side].filter((x) => x.id !== id);
        if (studio.selectedId === id) studio.selectedId = null;
        render();
      });
    });
  }

  // Canvas pointer events (drag to reposition)
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const pos = getCanvasCoords(e);
    const els = getCurrentElements();
    let hit = null;
    for (let i = els.length - 1; i >= 0; i--) {
      const b = getElementBounds(els[i]);
      if (pos.x >= b.x - 10 && pos.x <= b.x + b.width + 10 && pos.y >= b.y - 10 && pos.y <= b.y + b.height + 10) {
        hit = els[i];
        break;
      }
    }
    if (hit) {
      studio.selectedId = hit.id;
      studio.dragging = true;
      studio.dragOffsetX = pos.x - hit.x;
      studio.dragOffsetY = pos.y - hit.y;
      canvas.setPointerCapture(e.pointerId);
    } else {
      studio.selectedId = null;
    }
    render();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!studio.dragging || !studio.selectedId) return;
    const pos = getCanvasCoords(e);
    const el = getCurrentElements().find((x) => x.id === studio.selectedId);
    if (!el) return;
    el.x = Math.max(145, Math.min(375, pos.x - studio.dragOffsetX));
    el.y = Math.max(130, Math.min(460, pos.y - studio.dragOffsetY));
    render();
  });

  canvas.addEventListener('pointerup', () => {
    studio.dragging = false;
  });

  // Front / Back view toggle
  const frontBtn = document.getElementById('view-front-btn');
  const backBtn = document.getElementById('view-back-btn');

  function setSide(side) {
    studio.side = side;
    studio.selectedId = null;
    frontBtn.className = `px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition ${side === 'front' ? 'bg-[#111111] text-white' : 'text-[#6F6A63]'}`;
    backBtn.className = `px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition ${side === 'back' ? 'bg-[#111111] text-white' : 'text-[#6F6A63]'}`;
    render();
  }

  frontBtn.addEventListener('click', () => setSide('front'));
  backBtn.addEventListener('click', () => setSide('back'));

  // Color & Size selection
  document.querySelectorAll('[data-tee-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      studio.color = btn.dataset.teeColor;
      document.querySelectorAll('[data-tee-color]').forEach((b) => {
        const active = b.dataset.teeColor === studio.color;
        b.classList.toggle('ring-2', active);
        b.classList.toggle('ring-[#111111]', active);
        b.classList.toggle('ring-offset-2', active);
      });
      render();
    });
  });

  document.querySelectorAll('[data-tee-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      studio.size = btn.dataset.teeSize;
      document.querySelectorAll('[data-tee-size]').forEach((b) => {
        const active = b.dataset.teeSize === studio.size;
        b.className = `px-3 py-1.5 rounded-lg text-xs font-semibold border ${active ? 'bg-[#111111] text-white border-[#111111]' : 'border-[#E5DFD5]'}`;
      });
    });
  });

  // Add Text
  document.getElementById('text-color').addEventListener('input', (e) => {
    document.getElementById('text-color-hex').textContent = e.target.value.toUpperCase();
    const sel = getCurrentElements().find((x) => x.id === studio.selectedId && x.type === 'text');
    if (sel) {
      sel.color = e.target.value;
      render();
    }
  });

  document.getElementById('text-font').addEventListener('change', (e) => {
    const sel = getCurrentElements().find((x) => x.id === studio.selectedId && x.type === 'text');
    if (sel) {
      sel.font = e.target.value;
      render();
    }
  });

  document.getElementById('add-text-btn').addEventListener('click', () => {
    const input = document.getElementById('text-input');
    const text = input.value.trim();
    if (!text) {
      showToast('Please enter some text first.', 'info');
      return;
    }
    const id = `txt-${Date.now()}`;
    studio[studio.side].push({
      id,
      type: 'text',
      text,
      font: document.getElementById('text-font').value,
      color: document.getElementById('text-color').value,
      x: 260,
      y: 255,
      scale: 100
    });
    studio.selectedId = id;
    input.value = '';
    render();
  });

  // Upload Image
  document.getElementById('image-upload').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      showToast('Please upload a PNG, JPG, or JPEG file.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be smaller than 5MB.', 'error');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('image', file);
      const uploaded = await apiFetch('/api/upload', { method: 'POST', body: formData });
      const src = uploaded.url;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const maxDim = 150;
        const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
        const id = `img-${Date.now()}`;
        studio.imageCache.set(src, img);
        studio[studio.side].push({
          id,
          type: 'image',
          name: file.name,
          src,
          baseWidth: Math.round(img.width * ratio),
          baseHeight: Math.round(img.height * ratio),
          x: 260,
          y: 270,
          scale: 100
        });
        studio.selectedId = id;
        render();
        showToast('Artwork added to canvas!');
      };
      img.src = src;
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
  });

  // Scale slider
  document.getElementById('element-scale').addEventListener('input', (e) => {
    const sel = getCurrentElements().find((x) => x.id === studio.selectedId);
    if (!sel) return;
    sel.scale = Number(e.target.value);
    render();
  });

  document.getElementById('remove-selected-btn').addEventListener('click', () => {
    if (!studio.selectedId) return;
    studio[studio.side] = studio[studio.side].filter((x) => x.id !== studio.selectedId);
    studio.selectedId = null;
    render();
  });

  document.getElementById('clear-side-btn').addEventListener('click', () => {
    studio[studio.side] = [];
    studio.selectedId = null;
    render();
  });

  // Add Custom Tee to Cart
  document.getElementById('add-custom-cart-btn').addEventListener('click', async () => {
    if (studio.front.length === 0 && studio.back.length === 0) {
      showToast('Add at least one text or image element before adding to bag.', 'info');
      return;
    }

    const btn = document.getElementById('add-custom-cart-btn');
    btn.disabled = true;
    btn.textContent = 'Saving Design...';

    try {
      const frontPreview = exportSidePreview('front');
      const backPreview = exportSidePreview('back');
      const qty = Math.max(1, Number(document.getElementById('tee-qty').value || 1));
      const title = document.getElementById('design-title').value.trim() || 'Custom Aself-Craft Tee';

      await apiFetch('/api/cart/custom', {
        method: 'POST',
        body: JSON.stringify({
          title,
          tshirt_color: studio.color,
          size: studio.size,
          quantity: qty,
          front_elements: studio.front,
          back_elements: studio.back,
          front_preview_url: frontPreview,
          back_preview_url: backPreview
        })
      });

      await refreshCartBadge();
      showToast('Custom T-shirt added to your bag!');
      setTimeout(() => {
        window.location.href = '/cart';
      }, 650);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Add Custom Tee to Bag';
    }
  });

  render();
});

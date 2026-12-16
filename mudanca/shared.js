(function () {
  const SUPABASE_URL = 'https://hvweaufixtzvdnhvjleu.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_VzD08I3O3Y5acOvemJnz_Q_MhB0pTiu';
  const STORAGE_BUCKET = 'mudanca-fotos';
  const ADMIN_EMAIL = 'vitorsouzapqd@gmail.com';

  const CATEGORIES = [
    'Móveis',
    'Eletrodomésticos',
    'Eletrônicos',
    'Cozinha',
    'Decoração',
    'Outros'
  ];

  const CONDITIONS = [
    'Novo / Lacrado',
    'Seminovo',
    'Bom estado',
    'Com marcas de uso'
  ];

  const STATUS_META = {
    available: { label: 'Disponível', className: 'badge-available' },
    reserved: { label: 'Reservado', className: 'badge-reserved' },
    sold: { label: 'Vendido', className: 'badge-sold' }
  };

  function createClient() {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('Biblioteca Supabase não carregou.');
    }
    return window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  }

  function formatBRL(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 'R$ 0,00';
    if (num === 0) return 'Doação';
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizePhoneBR(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('55') && digits.length >= 12) return digits;
    if (digits.length === 10 || digits.length === 11) return '55' + digits;
    return digits;
  }

  function buildWhatsAppUrl(phoneRaw, item, itemUrl) {
    const phone = normalizePhoneBR(phoneRaw);
    if (!phone) return '';
    const priceText = formatBRL(item.price);
    const msg =
      `Oi Vítor! Vi o anúncio no seu bazar de mudança e tenho interesse em:\n` +
      `*${item.title}* (${priceText})\n` +
      (itemUrl ? `${itemUrl}` : '');
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  /**
   * Comprime imagem no navegador (redimensiona para no máx 1600px e converte para JPEG 0.82)
   * para uploads rápidos pelo celular e carregamento leve na vitrine.
   */
  async function compressImageFile(file, maxSize = 1600, quality = 0.82) {
    if (!file || !file.type.startsWith('image/')) {
      throw new Error('Selecione apenas arquivos de imagem.');
    }
    // Se já for webp/jpeg pequeno (< 220 KB), evita recompressão desnecessária
    if (file.size < 220 * 1024 && (file.type === 'image/jpeg' || file.type === 'image/webp')) {
      return { blob: file, ext: file.type === 'image/webp' ? 'webp' : 'jpg', contentType: file.type };
    }

    const bitmap = await loadImageForCanvas(file);
    try {
      let { width, height } = bitmap;
      if (width > maxSize || height > maxSize) {
        const scale = Math.min(maxSize / width, maxSize / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error('Falha ao processar imagem.'))),
          'image/jpeg',
          quality
        );
      });

      return { blob, ext: 'jpg', contentType: 'image/jpeg' };
    } finally {
      if (typeof bitmap.close === 'function') {
        bitmap.close();
      }
    }
  }

  function loadImageForCanvas(file) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(file).catch(() => loadViaHtmlImage(file));
    }
    return loadViaHtmlImage(file);
  }

  function loadViaHtmlImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Não foi possível ler a imagem selecionada.'));
      };
      img.src = url;
    });
  }

  function makeStoragePath(itemFolder, ext) {
    const rand = Math.random().toString(36).slice(2, 8);
    return `${itemFolder}/${Date.now()}-${rand}.${ext}`;
  }

  window.BazarShared = {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    STORAGE_BUCKET,
    ADMIN_EMAIL,
    CATEGORIES,
    CONDITIONS,
    STATUS_META,
    createClient,
    formatBRL,
    escapeHtml,
    normalizePhoneBR,
    buildWhatsAppUrl,
    compressImageFile,
    makeStoragePath
  };
})();

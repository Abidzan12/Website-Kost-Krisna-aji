const formatIdr = (value) => new Intl.NumberFormat('id-ID').format(Number(value || 0))

export function buildMockChatReply(message, roomStats = null) {
  const normalized = message.toLowerCase()

  if (normalized.includes('harga') || normalized.includes('sewa') || normalized.includes('tersedia') || normalized.includes('kosong')) {
    const priceText = roomStats?.min_price
      ? `Harga kamar mulai dari Rp ${formatIdr(roomStats.min_price)} hingga Rp ${formatIdr(roomStats.max_price)} per bulan.`
      : 'Harga kamar mulai dari Rp 1.250.000 per bulan dan Rp 1.500.000 per bulan untuk tipe Deluxe AC.'
    const availabilityText =
      typeof roomStats?.available_rooms === 'number'
        ? ` Saat ini terdapat ${roomStats.available_rooms} dari ${roomStats.total_rooms} kamar yang tersedia.`
        : ''
    return {
      intent: 'harga_ketersediaan',
      reply: `${priceText}${availabilityText}`,
      is_out_of_context: false,
    }
  }

  if (normalized.includes('fasilitas') || normalized.includes('wifi') || normalized.includes('ac') || normalized.includes('parkir')) {
    return {
      intent: 'fasilitas',
      reply:
        'Kamar dilengkapi AC 1 PK, Wi-Fi 50 Mbps, TV, kasur double bed, kamar mandi dalam, meja, dan lemari. Tersedia juga dapur bersama serta area parkir motor dan mobil.',
      is_out_of_context: false,
    }
  }

  if (normalized.includes('booking') || normalized.includes('survei') || normalized.includes('survey') || normalized.includes('pesan')) {
    return {
      intent: 'booking_aturan',
      reply:
        'Pilih kamar yang tersedia di menu Kamar, isi formulir survei atau booking beserta nomor WhatsApp aktif, lalu pengelola akan menghubungi Anda untuk konfirmasi jadwal.',
      is_out_of_context: false,
    }
  }

  if (normalized.includes('lokasi') || normalized.includes('alamat') || normalized.includes('dimana') || normalized.includes('mana')) {
    return {
      intent: 'lokasi',
      reply:
        'Kost Krisna Aji berada di Jl. Kaliurang, Dayu, Sinduharjo, Kec. Ngaglik, Kabupaten Sleman, DI Yogyakarta. Survei lokasi dapat dilakukan pukul 09.00–17.00 WIB.',
      is_out_of_context: false,
    }
  }

  return {
    intent: 'out_of_context',
    reply:
      'Saya dapat membantu menjawab pertanyaan tentang harga, ketersediaan kamar, fasilitas, lokasi, dan cara booking di Kost Krisna Aji.',
    is_out_of_context: true,
  }
}

async function fetchRoomStats(dbPool) {
  if (!dbPool) return null
  try {
    const result = await dbPool.query(
      "SELECT COUNT(*)::int AS total_rooms, COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS available_rooms, MIN(price_monthly)::int AS min_price, MAX(price_monthly)::int AS max_price FROM rooms",
    )
    return result.rows[0] || null
  } catch {
    return null
  }
}

async function callAiService({ sessionId, message, availableRooms, env, httpClient }) {
  const baseUrl = String(env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '')
  const configuredPath = env.AI_CHAT_ENDPOINT || '/api/v1/chat'
  const candidateUrls = configuredPath.startsWith('http')
    ? [configuredPath]
    : Array.from(new Set([`${baseUrl}${configuredPath}`, `${baseUrl}/predict`, `${baseUrl}/chat`]))

  const requestBody = { session_id: sessionId, message }
  if (typeof availableRooms === 'number') {
    requestBody.available_rooms = availableRooms
  }

  // Total timeout kept strictly below the frontend's 20s axios timeout so fallback reaches the UI.
  const totalTimeoutMs = Number(env.AI_TIMEOUT_MS) || 12000
  const deadline = Date.now() + totalTimeoutMs

  let lastError = null
  for (const url of candidateUrls) {
    const remainingMs = deadline - Date.now()
    if (remainingMs <= 0) break
    try {
      const response = await httpClient.post(url, requestBody, { timeout: remainingMs })
      const payload = response.data?.data || response.data
      const reply = payload?.reply || payload?.bot_reply
      if (!reply) throw new Error('Respons AI tidak memiliki reply')
      return {
        intent: payload.intent || 'general',
        reply,
        is_out_of_context: Boolean(payload.is_out_of_context),
      }
    } catch (error) {
      lastError = error
      // Only try alternate endpoint paths on 404; network errors and timeouts should fail fast.
      if (error?.response?.status !== 404) break
    }
  }
  throw lastError || new Error('Layanan AI tidak dapat dihubungi')
}

export async function processChatMessage({
  sessionId,
  message,
  dbPool,
  env = process.env,
  httpClient,
}) {
  let answer
  let isFallback = false
  const roomStats = await fetchRoomStats(dbPool)

  if (String(env.AI_MOCK_MODE).toLowerCase() === 'true') {
    answer = buildMockChatReply(message, roomStats)
  } else {
    try {
      answer = await callAiService({
        sessionId,
        message,
        availableRooms: roomStats?.available_rooms,
        env,
        httpClient,
      })
    } catch {
      answer = {
        intent: 'fallback',
        reply:
          'Layanan asisten sedang sibuk. Untuk informasi harga, ketersediaan, atau jadwal survei, silakan hubungi pengelola melalui WhatsApp.',
        is_out_of_context: false,
      }
      isFallback = true
    }
  }

  let historyId = null
  if (dbPool) {
    try {
      const history = await dbPool.query(
        'INSERT INTO chat_histories (session_id, user_message, predicted_intent, bot_reply, is_fallback) VALUES ($1,$2,$3,$4,$5) RETURNING id',
        [sessionId, message, answer.intent, answer.reply, isFallback],
      )
      historyId = history.rows[0]?.id || null
    } catch (error) {
      console.error('Gagal menyimpan riwayat chat:', error.message)
    }
  }

  return {
    session_id: sessionId,
    intent: answer.intent,
    reply: answer.reply,
    is_fallback: isFallback,
    history_id: historyId,
    persisted: Boolean(historyId),
  }
}

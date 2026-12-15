import Joi from 'joi'

const whatsapp = Joi.string()
  .pattern(/^(\+62|62|0)8[1-9][0-9]{7,11}$/)
  .messages({
    'string.empty': 'Nomor WhatsApp wajib diisi',
    'any.required': 'Nomor WhatsApp wajib diisi',
    'string.pattern.base': 'Nomor WhatsApp wajib diawali 08, 62, atau +62 dan terdiri dari 10-15 digit',
  })

const uuid = Joi.string()
  .guid({ version: ['uuidv4', 'uuidv5'] })
  .messages({
    'string.guid': 'Format ID tidak valid',
    'any.required': 'ID wajib diisi',
  })

const todayJakarta = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)

const isValidIsoDate = (value) => {
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

const isoDate = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => (!isValidIsoDate(value) ? helpers.error('date.base') : value))
  .messages({
    'string.pattern.base': 'Format tanggal harus YYYY-MM-DD',
    'date.base': 'Tanggal tidak valid di kalender',
  })

const safeMediaUrl = Joi.string()
  .trim()
  .max(500)
  .custom((value, helpers) => {
    if (!value) return value
    if (value.startsWith('/') && !value.startsWith('//')) return value
    try {
      const parsed = new URL(value)
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return value
    } catch {
      return helpers.error('string.uri')
    }
    return helpers.error('string.uri')
  })
  .messages({
    'string.uri': 'URL foto harus berupa alamat http/https atau path gambar yang valid',
  })

const imageUrl = safeMediaUrl.allow('', null)

export const schemas = {
  roomQuery: Joi.object({
    status: Joi.string().valid('AVAILABLE', 'OCCUPIED').messages({
      'any.only': 'Filter status kamar hanya boleh AVAILABLE atau OCCUPIED',
    }),
    search: Joi.string().trim().max(80).allow(''),
  }),
  roomId: Joi.object({ id: uuid.required() }),
  booking: Joi.object({
    room_id: uuid.required(),
    booking_type: Joi.string().valid('SURVEY', 'BOOKING').required().messages({
      'any.only': 'Jenis pengajuan harus SURVEY atau BOOKING',
      'any.required': 'Jenis pengajuan wajib dipilih',
    }),
    applicant_name: Joi.string().trim().min(3).max(100).required().messages({
      'string.empty': 'Nama lengkap wajib diisi',
      'string.min': 'Nama lengkap minimal 3 karakter',
      'string.max': 'Nama lengkap maksimal 100 karakter',
      'any.required': 'Nama lengkap wajib diisi',
    }),
    whatsapp_number: whatsapp.required(),
    planned_date: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .custom((value, helpers) => {
        if (!isValidIsoDate(value)) return helpers.error('date.base')
        if (value < todayJakarta()) return helpers.error('date.min')
        return value
      })
      .required()
      .messages({
        'string.pattern.base': 'Format tanggal rencana harus YYYY-MM-DD',
        'date.base': 'Tanggal rencana tidak valid di kalender',
        'date.min': 'Tanggal rencana tidak boleh sebelum hari ini',
        'any.required': 'Tanggal rencana wajib diisi',
      }),
    duration_months: Joi.number().integer().min(1).max(24).default(1).messages({
      'number.min': 'Durasi sewa minimal 1 bulan',
      'number.max': 'Durasi sewa maksimal 24 bulan',
    }),
    promo_source: Joi.string()
      .valid(
        'Website',
        'Instagram',
        'Facebook',
        'TikTok',
        'Mamikos',
        'Lainnya',
        'Google Maps',
        'Lewat Depan Kos',
        'Media Sosial',
        'Teman',
      )
      .required()
      .messages({
        'any.only': 'Sumber informasi tidak valid',
        'any.required': 'Sumber informasi wajib dipilih',
      }),
    notes: Joi.string().trim().max(500).allow('', null).messages({
      'string.max': 'Catatan maksimal 500 karakter',
    }),
  }),
  login: Joi.object({
    username: Joi.string().trim().max(50).required().messages({
      'string.empty': 'Username wajib diisi',
      'any.required': 'Username wajib diisi',
    }),
    password: Joi.string().min(1).max(100).required().messages({
      'string.empty': 'Password wajib diisi',
      'any.required': 'Password wajib diisi',
    }),
  }),
  room: Joi.object({
    room_number: Joi.string().trim().max(20).required().messages({
      'string.empty': 'Nomor kamar wajib diisi',
      'any.required': 'Nomor kamar wajib diisi',
    }),
    room_type: Joi.string().trim().max(50).required().messages({
      'string.empty': 'Tipe kamar wajib diisi',
      'any.required': 'Tipe kamar wajib diisi',
    }),
    price_monthly: Joi.number().integer().positive().required().messages({
      'number.positive': 'Harga per bulan harus lebih dari 0',
      'any.required': 'Harga per bulan wajib diisi',
    }),
    price_quarterly: Joi.number().integer().positive().allow(null).messages({
      'number.positive': 'Harga paket 3 bulan harus lebih dari 0',
    }),
    status: Joi.string().valid('AVAILABLE', 'OCCUPIED').default('AVAILABLE'),
    size_sqm: Joi.string().trim().max(20).required().messages({
      'string.empty': 'Ukuran kamar wajib diisi',
      'any.required': 'Ukuran kamar wajib diisi',
    }),
    facilities: Joi.array().items(Joi.string().trim().max(80)).default([]),
    description: Joi.string().trim().allow('', null),
    image_url: imageUrl,
    media: Joi.array()
      .items(
        Joi.object({
          url: safeMediaUrl.min(1).required(),
          type: Joi.string().valid('image', 'video').required(),
        }),
      )
      .max(12)
      .default([]),
  }),
  bookingStatus: Joi.object({
    status: Joi.string().valid('APPROVED', 'REJECTED').required().messages({
      'any.only': 'Status harus APPROVED atau REJECTED',
      'any.required': 'Status pengajuan wajib diisi',
    }),
    entry_date: isoDate.optional(),
    due_date: isoDate.optional(),
  }),
  bookingQuery: Joi.object({
    status: Joi.string().valid('PENDING', 'APPROVED', 'REJECTED'),
  }),
  chat: Joi.object({
    session_id: Joi.string().trim().min(3).max(64).required().messages({
      'any.required': 'Session ID wajib diisi',
    }),
    message: Joi.string().trim().min(2).max(500).required().messages({
      'string.empty': 'Pesan tidak boleh kosong',
      'string.min': 'Pesan minimal 2 karakter',
      'string.max': 'Pesan maksimal 500 karakter',
      'any.required': 'Pesan wajib diisi',
    }),
  }),
  tenantQuery: Joi.object({
    lease_status: Joi.string().valid('ACTIVE', 'ENDED'),
  }),
  tenant: Joi.object({
    room_id: uuid.required(),
    tenant_name: Joi.string().trim().min(3).max(100).required().messages({
      'string.empty': 'Nama penyewa wajib diisi',
      'string.min': 'Nama penyewa minimal 3 karakter',
      'any.required': 'Nama penyewa wajib diisi',
    }),
    whatsapp_number: whatsapp.required(),
    entry_date: isoDate.required().messages({
      'any.required': 'Tanggal masuk wajib diisi',
    }),
    due_date: isoDate
      .custom((value, helpers) => {
        const entry = helpers.state.ancestors?.[0]?.entry_date
        if (entry && value < entry) return helpers.error('date.min')
        return value
      })
      .required()
      .messages({
        'date.min': 'Tanggal jatuh tempo tidak boleh sebelum tanggal masuk',
        'any.required': 'Tanggal jatuh tempo wajib diisi',
      }),
    rent_amount: Joi.number().integer().positive().required().messages({
      'number.positive': 'Nominal sewa harus lebih dari 0',
      'any.required': 'Nominal sewa wajib diisi',
    }),
    payment_status: Joi.string().valid('PAID', 'DUE_SOON', 'OVERDUE').default('PAID'),
  }),
  tenantUpdate: Joi.object({
    due_date: isoDate,
    payment_status: Joi.string().valid('PAID', 'DUE_SOON', 'OVERDUE'),
    lease_status: Joi.string().valid('ACTIVE', 'ENDED'),
  }).min(1),
}

export function validate(schema, source = 'body') {
  return (request, response, next) => {
    const { error, value } = schema.validate(request[source], {
      abortEarly: false,
      stripUnknown: true,
    })
    if (error) {
      return response.status(400).json({
        status: 'error',
        message: 'Data yang dikirim belum valid',
        errors: error.details.map((detail) => ({
          field: detail.path.join('.'),
          message: detail.message,
        })),
      })
    }
    if (source === 'query') request.validatedQuery = value
    else request[source] = value
    next()
  }
}

const supabase = require('../config/supabase')

module.exports = async (file, folder) => {
  const fileName = `${folder}/${Date.now()}-${file.originalname}`

  const { error } = await supabase.storage
    .from(process.env.SUPABASE_BUCKET)
    .upload(fileName, file.buffer, {
      contentType: file.mimetype
    })

  if (error) throw error

  const { data } = supabase.storage
    .from(process.env.SUPABASE_BUCKET)
    .getPublicUrl(fileName)

  return data.publicUrl
}

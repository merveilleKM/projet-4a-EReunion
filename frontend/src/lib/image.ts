/**
 * Réduit une photo choisie par l'utilisateur en un carré de `size` pixels (recadré au centre)
 * et la renvoie sous forme de texte (data URL JPEG) : assez léger pour rester dans le navigateur.
 * Rejette si le fichier n'est pas une image lisible.
 */
export async function squarePhoto(file: File, size = 160): Promise<string> {
  const image = await createImageBitmap(file)
  const side = Math.min(image.width, image.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')
  // Le JPEG ne gère pas la transparence : fond blanc
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size, size)
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

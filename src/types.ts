export type Wish = {
  id?: string
  sender: string
  receiver: string
  occasion: string
  heading: string
  description: string
  message: string
  template: string
  textColor: string
  backgroundColor?: string
  backgroundImage?: string
  font: string
  textSize: string
  animation: string
  musicTrack: string
  soundEffects: boolean
  photo?: string
  music: boolean
  createdAt: number
  ownerUid?: string
  expiresAt?: number
}

export type WishTemplate = {
  id: string
  name: string
  category: string
  color: string
  background: string
  accent: string
  preview: string
}

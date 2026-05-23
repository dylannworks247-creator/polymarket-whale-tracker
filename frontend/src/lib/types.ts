export interface Trade {
  id: string
  market_id: string
  market_title: string
  side: string
  size: number
  price: number
  amount_usd: number
  wallet: string
  wallet_volume: number
  signal: "WATCH" | "ALERT" | "URGENT"
  hours_left: number | null
  timestamp: string
  is_whale: boolean
}

export interface Market {
  id: string
  title: string
  end_date_iso: string
  hours_left: number
  volume: number
  liquidity: number
  outcomes: string[]
}

export interface WalletStat {
  address: string
  volume: number
  trades: number
  win_rate: number
}

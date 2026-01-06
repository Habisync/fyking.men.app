// Google Analytics type declarations
declare global {
  interface Window {
    gtag: (command: string, eventName: string, properties?: any) => void
  }
}

export {}

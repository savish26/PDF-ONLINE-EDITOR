declare module 'react-signature-canvas' {
  import React from 'react'

  interface SignatureCanvasProps {
    canvasProps?: React.CanvasHTMLAttributes<HTMLCanvasElement>
    clearOnResize?: boolean
    minWidth?: number
    maxWidth?: number
    minDistance?: number
    backgroundColor?: string
    penColor?: string
    velocityFilterWeight?: number
    onBegin?: () => void
    onEnd?: () => void
  }

  class SignatureCanvas extends React.Component<SignatureCanvasProps> {
    clear(): void
    isEmpty(): boolean
    fromDataURL(dataURL: string, options?: object): void
    toDataURL(type?: string, encoderOptions?: number): string
    getTrimmedCanvas(): HTMLCanvasElement
    getCanvas(): HTMLCanvasElement
    fromData(pointGroups: object[]): void
    toData(): object[]
    off(): void
    on(): void
  }

  export default SignatureCanvas
}

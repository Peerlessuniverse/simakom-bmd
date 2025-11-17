
import React, { useEffect, useRef } from 'react';

declare var QRious: any;

interface QrCodeProps {
  value: string;
  size?: number;
}

const QrCode: React.FC<QrCodeProps> = ({ value, size = 128 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current && typeof QRious !== 'undefined') {
      new QRious({
        element: canvasRef.current,
        value: value,
        size: size,
        level: 'H',
      });
    }
  }, [value, size]);

  return <canvas ref={canvasRef} />;
};

export default QrCode;

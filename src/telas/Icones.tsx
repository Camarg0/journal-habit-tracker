import type { SVGProps } from 'react';

const Icone = ({ lado, d, ...resto }: { lado: number; d: string } & SVGProps<SVGSVGElement>) => (
  <svg viewBox={`0 0 ${lado} ${lado}`} width={lado} height={lado} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...resto}>
    <path d={d} />
  </svg>
);

export const Anterior = () => <Icone lado={20} d="M12 4l-6 6 6 6" strokeWidth="2" />;
export const Proximo = () => <Icone lado={20} d="M8 4l6 6-6 6" strokeWidth="2" />;
export const Clique = () => (
  <Icone lado={16} d="M5.6 5.6l3.1 8.6 1.7-3.8 3.8-1.7zM5.4 1v1.7M1 5.4h1.7M2.3 2.3l1.2 1.2M8.5 2.3L7.4 3.4" strokeWidth="1.5" />
);
export const Lapis = () => <Icone lado={22} d="M4 17.5l1-4L14.5 4l3 3L8 16.5zM12.5 6l3 3" />;
export const Quadriculado = () => <Icone lado={22} d="M4 4h14v14H4zM4 8.7h14M4 13.3h14M8.7 4v14M13.3 4v14" />;
export const Certo = () => <Icone lado={16} d="M3.5 8.5l3 3 6-7" strokeWidth="2.2" />;
export const Apagar = () => <Icone lado={16} d="M4 4l8 8M12 4l-8 8" />;
export const Caderno = () => <Icone lado={22} d="M5 5h12v13H5zM8 3v4M11 3v4M14 3v4M8 11h6M8 14.5h4" />;

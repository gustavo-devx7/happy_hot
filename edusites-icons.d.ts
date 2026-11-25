declare module "@edusites/icons/core" {
  export function svgIconeAsync(options: {
    nome: string;
    cor?: string;
    tamanho?: number;
    className?: string;
  }): Promise<string | null>;
}

/**
 * Contrato do carrinho. O navegador guarda apenas ICartItem; preços, estoque
 * e totais vêm sempre do servidor (getCartSummary em app/cart/actions.ts).
 */

import type { TProductVoltage } from "@/lib/voltage";
import type { IProductDimensions } from "@/types/product";

export interface ICartItem {
  productId: number;
  quantity: number;
  /**
   * Voltagem escolhida. Ausente quando o produto não tem essa opção.
   * Itens antigos guardados no navegador também vêm sem este campo.
   */
  voltage?: TProductVoltage;
}

export interface ICartLine {
  productId: number;
  sku: string;
  name: string;
  capacity: string;
  image: string;
  dimensions: IProductDimensions;
  /** Peso unitário em kg */
  weight: number;
  /** Preço unitário em reais */
  unitPrice: number;
  formattedUnitPrice: string;
  /** Quantidade já limitada ao estoque compartilhado do produto */
  quantity: number;
  /** Maior quantidade que o estoque atual ainda permite nesta linha */
  maxQuantity: number;
  /** Null quando o produto não tem variação de voltagem */
  voltage: TProductVoltage | null;
  lineTotal: number;
  formattedLineTotal: string;
}

export type TCartNoticeCode =
  | "VOLTAGE_REQUIRED"
  | "VOLTAGE_INVALID"
  | "VOLTAGE_NOT_ALLOWED"
  | "OUT_OF_STOCK"
  | "QUANTITY_ADJUSTED"
  | "UNAVAILABLE";

/**
 * Aviso do carrinho. O checkout decide pelo code; message só é exibido.
 * productId falta no aviso agregado de produtos que saíram do catálogo.
 */
export interface ICartNotice {
  code: TCartNoticeCode;
  productId?: number;
  voltage?: TProductVoltage | null;
  message: string;
}

export interface ICartSummary {
  lines: ICartLine[];
  /** Avisos sobre itens removidos ou com quantidade reduzida */
  notices: ICartNotice[];
  itemCount: number;
  subtotal: number;
  formattedSubtotal: string;
}

export type TShippingStatus = "pending" | "quoted" | "error";

export interface IShippingOption {
  /**
   * Id estável do serviço. No Melhor Envio é o id do serviço; na Central do
   * Frete é um hash da transportadora, do tipo e do modal — o id da cotação
   * muda a cada cálculo e não é usado. 0 é a retirada no local.
   */
  serviceId: number;
  /** Nome da transportadora; vazio quando a API não informa */
  company: string;
  /** Nome do serviço (ex.: "PAC") */
  name: string;
  /** Valor em reais */
  price: number;
  /** Prazo em dias úteis */
  deliveryDays: number;
}

export interface IShippingQuote {
  status: TShippingStatus;
  /** Valor do frete em reais; null enquanto não houver cotação */
  price: number | null;
  /** Prazo em dias úteis; null enquanto não houver cotação */
  deliveryDays: number | null;
  /** Mensagem amigável quando status é "error" */
  message: string | null;
  /** Opção escolhida (a mais barata, ou a que a pessoa selecionou) */
  serviceId: number | null;
  company: string | null;
  serviceName: string | null;
  /**
   * Opções do carrinho. No máximo duas entregas: a mais barata e, se houver,
   * a segunda mais barata. Se os dois prazos forem iguais, o da mais barata
   * sobe um dia. A retirada no local entra em seguida, sempre de graça.
   * company e name das entregas ficam vazios: o nome da transportadora não
   * aparece.
   */
  options: IShippingOption[];
}

export interface IShippingResult {
  status: "idle" | "error" | "success";
  message: string;
  quote: IShippingQuote | null;
}

export const shippingInitialState: IShippingResult = {
  status: "idle",
  message: "",
  quote: null,
};

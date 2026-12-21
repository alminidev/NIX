import { formatCurrency } from "@/lib/cart-calculation";
import type { IShippingOption, IShippingQuote } from "@/types/cart";

/** Id reservado: não existe na cotação. O preço é sempre zero. */
export const localPickupServiceId = 0;

export const localPickupOption: IShippingOption = {
  serviceId: localPickupServiceId,
  company: "",
  name: "Retirada no local",
  price: 0,
  deliveryDays: 0,
};

export const localPickupFallbackMessage =
  "Não foi possível cotar a entrega. A retirada no local continua disponível, sem custo.";

export function isLocalPickup(serviceId: number | null | undefined) {
  return serviceId === localPickupServiceId;
}

/** Id da opção escolhida no formulário. 0 é a retirada no local. */
export function readShippingServiceId(formData: FormData) {
  const raw = formData.get("shippingServiceId");
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return id >= 0 ? id : null;
}

/** "Grátis" quando o frete é zero, para não parecer um valor somado ao pedido. */
export function formatShippingAmount(price: number) {
  return price === 0 ? "Grátis" : formatCurrency(price);
}

/**
 * Cotação só da retirada no local. O valor não vem do navegador nem do
 * provedor de frete: a retirada é sempre grátis.
 */
export function localPickupQuote(
  carriers: IShippingOption[] = [],
  message: string | null = null,
): IShippingQuote {
  return {
    status: "quoted",
    price: 0,
    deliveryDays: null,
    message,
    serviceId: localPickupServiceId,
    company: null,
    serviceName: null,
    options: [
      ...carriers.filter((option) => !isLocalPickup(option.serviceId)),
      localPickupOption,
    ],
  };
}

/**
 * Inclui a retirada no local na cotação do carrinho.
 *
 * Com entrega disponível, ela entra no fim e a opção já escolhida continua
 * valendo. Se a pessoa escolheu a retirada, o frete fica zero. Se a cotação
 * da entrega falhou e nenhuma entrega foi escolhida, só a retirada aparece.
 */
export function offerLocalPickup(
  quote: IShippingQuote,
  serviceId?: number | null,
): IShippingQuote {
  if (isLocalPickup(serviceId)) {
    return localPickupQuote(quote.status === "quoted" ? quote.options : []);
  }

  if (quote.status !== "quoted" || quote.price === null) {
    if (quote.status === "error" && serviceId == null) {
      return localPickupQuote([], localPickupFallbackMessage);
    }

    return quote;
  }

  return {
    ...quote,
    options: [
      ...quote.options.filter((option) => !isLocalPickup(option.serviceId)),
      localPickupOption,
    ],
  };
}

/** Texto do prazo para a pessoa (ex.: "7 dias úteis"). */
export function formatDeliveryDays(days: number) {
  if (days === 0) return "No mesmo dia";
  if (days === 1) return "1 dia útil";
  return `${days} dias úteis`;
}

/** Rótulo da opção no carrinho. A retirada não usa prazo de entrega. */
export function shippingChoiceLabel(option: IShippingOption) {
  if (isLocalPickup(option.serviceId)) return localPickupOption.name;
  return formatDeliveryDays(option.deliveryDays);
}

function cents(value: number) {
  return Math.round(value * 100);
}

function byPrice(a: IShippingOption, b: IShippingOption) {
  return (
    cents(a.price) - cents(b.price) ||
    a.deliveryDays - b.deliveryDays ||
    a.serviceId - b.serviceId
  );
}

function choice(
  source: IShippingOption,
  deliveryDays: number,
): IShippingOption {
  return {
    serviceId: source.serviceId,
    company: "",
    name: "",
    price: source.price,
    deliveryDays,
  };
}

/**
 * Opções que a pessoa escolhe no checkout.
 *
 * Ficam o frete mais barato e o segundo mais barato, cada um com o preço
 * e o prazo da própria cotação. Empate de preço fica com o menor prazo e,
 * se ainda empatar, com o menor serviceId. No máximo duas entregas. A
 * cotação só define valor e prazo — o nome da transportadora não aparece.
 *
 * O rótulo da opção é o prazo. Se as duas tiverem o mesmo número de dias,
 * o primeiro (o mais barato) ganha um dia a mais, para as duas linhas
 * não ficarem iguais. Com uma única cotação, só ela aparece. A retirada
 * no local não entra aqui: ela é acrescentada depois, no fim.
 */
export function presentShippingChoices(
  options: IShippingOption[],
): IShippingOption[] {
  if (options.length === 0) return [];

  const sorted = [...options].sort(byPrice);
  const cheapest = sorted[0];
  if (sorted.length === 1) {
    return [choice(cheapest, cheapest.deliveryDays)];
  }

  const second = sorted[1];
  const cheapestDays =
    cheapest.deliveryDays === second.deliveryDays
      ? cheapest.deliveryDays + 1
      : cheapest.deliveryDays;

  return [
    choice(cheapest, cheapestDays),
    choice(second, second.deliveryDays),
  ];
}

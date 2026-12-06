import type { PlaceOrderUseCaseImpl } from "../../../domain/order/use-cases/place-order-use-case-impl.js";

export interface OrdersRouteDeps {
  placeOrderUseCase: PlaceOrderUseCaseImpl;
}

export function ordersRoute(deps: OrdersRouteDeps) {
  return deps;
}

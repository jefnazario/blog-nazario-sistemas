declare const __PEDIDO__: string;
export const GET = () => Response.json({ pedido: __PEDIDO__ });

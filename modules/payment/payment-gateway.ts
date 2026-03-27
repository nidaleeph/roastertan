export type PaymentMethodOption = {
  id: string;
  label: string;
  icon: string;
  description: string;
  enabled: boolean;
};

export function isPayMongoEnabled(): boolean {
  return !!(process.env.PAYMONGO_SECRET_KEY && process.env.PAYMONGO_PUBLIC_KEY);
}

export function getAvailablePaymentMethods(): PaymentMethodOption[] {
  const methods: PaymentMethodOption[] = [
    {
      id: "GCASH",
      label: "GCash",
      icon: "📱",
      description: "Pay via GCash and upload screenshot",
      enabled: true,
    },
    {
      id: "CASH_ON_PICKUP",
      label: "Cash on Pickup",
      icon: "💵",
      description: "Pay with cash when you pick up your order",
      enabled: true,
    },
  ];

  if (isPayMongoEnabled()) {
    methods.push(
      {
        id: "PAYMONGO_GCASH",
        label: "GCash (Auto)",
        icon: "📱",
        description: "Pay via GCash — instant verification",
        enabled: true,
      },
      {
        id: "PAYMONGO_MAYA",
        label: "Maya",
        icon: "💳",
        description: "Pay via Maya — instant verification",
        enabled: true,
      },
      {
        id: "PAYMONGO_CARD",
        label: "Credit/Debit Card",
        icon: "💳",
        description: "Visa, Mastercard — instant verification",
        enabled: true,
      },
    );
  }

  return methods;
}

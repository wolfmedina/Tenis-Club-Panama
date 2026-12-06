import React from 'react';
import {
  WooCommerceCheckoutPage,
  type FacilityCheckoutConfig,
  type WooCheckoutPlanType,
} from './WooCommerceCheckoutPage';

export type SubscriptionCheckoutPlanType = WooCheckoutPlanType;

interface SubscriptionCheckoutModalProps {
  isOpen: boolean;
  planType: SubscriptionCheckoutPlanType;
  moduleName?: string;
  facilityConfig?: FacilityCheckoutConfig;
  onCancel: () => void;
  onCompleteSuccess: () => void;
}

export const SubscriptionCheckoutModal: React.FC<SubscriptionCheckoutModalProps> = (props) => {
  return <WooCommerceCheckoutPage {...props} />;
};

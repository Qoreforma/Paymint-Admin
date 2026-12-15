import React from "react";
import { Card, Badge } from "reactstrap";
import { Col, Icon, Row } from "../../../../components/Component";
import { formatter } from "../../../../utils/Utils";
import { WalletAmountStatsCard } from "../giftcards/stats-card";
import { ServicesStatsCard } from "../transactions/stats-card";
import { WalletStatsCard } from "../wallet/stats-card";
export { default as YesterdayVsTodayCard } from "./YesterdayVsTodayCard";
export { default as ProviderWalletBalancesSection } from "./ProviderWalletBalancesSection";

export function WalletStatsSection({ data }) {
  return (
    <Row className="g-3 align-items-stretch">
      <Col lg={5}>
        <WalletAmountStatsCard
          data={data?.all?.total?.amount || 0}
          successful={data?.all?.successful?.amount || 0}
        />
      </Col>
      <Col lg={7}>
        <WalletStatsCard data={data?.all} />
      </Col>
    </Row>
  );
}

export function WalletBalances({ data, userStats }) {
  const combinedTotal =
    data?.combinedTotal ??
    (data?.amount || 0) +
      (data?.bonusBalance || 0) +
      (data?.rewardsBalance || 0) +
      (data?.lockedReferralRewards || 0) +
      (data?.commissionBalance || 0);

  return (
    <Row className="g-3 align-items-stretch">
      <Col md={6}>
        <div
          className="exec-wallet-stat-card"
          style={{
            padding: "22px 24px",
            minHeight: "100%",
            flexDirection: "column",
            alignItems: "stretch",
            gap: "12px",
          }}
        >
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-3">
              <div
                className="exec-stat-icon"
                style={{
                  background: "rgba(15, 61, 172, 0.1)",
                  color: "#0f3dac",
                }}
              >
                <Icon name="sign-kobo" />
              </div>
              <div>
                <div className="exec-stat-label">All Wallet Balances (Combined)</div>
                <div className="exec-stat-value">
                  {formatter("NGN").format(combinedTotal)}
                </div>
              </div>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-3 pt-2 border-top text-muted" style={{ fontSize: 12 }}>
            <span>Normal: <b className="text-dark">{formatter("NGN").format(data?.amount || 0)}</b></span>
            <span>Bonus/Cashback: <b className="text-success">{formatter("NGN").format(data?.bonusBalance || 0)}</b></span>
            <span>Spin Rewards: <b className="text-info">{formatter("NGN").format(data?.rewardsBalance || 0)}</b></span>
            <span>Locked Escrow: <b>{formatter("NGN").format(data?.lockedReferralRewards || 0)}</b></span>
          </div>
        </div>
      </Col>
      <Col md={6}>
        <div
          className="exec-wallet-stat-card"
          style={{
            padding: "22px 24px",
            minHeight: "100%",
            flexDirection: "column",
            alignItems: "stretch",
            gap: "12px",
          }}
        >
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-3">
              <div
                className="exec-stat-icon"
                style={{
                  background: "rgba(59, 130, 246, 0.1)",
                  color: "#2563eb",
                }}
              >
                <Icon name="users" />
              </div>
              <div>
                <div className="exec-stat-label">User Base &amp; Quality Pulse</div>
                <div className="exec-stat-value">
                  {(userStats?.total ?? data?.users ?? 0).toLocaleString()}
                  <span className="text-muted fw-normal ms-2" style={{ fontSize: 13 }}>
                    ({(data?.users || 0).toLocaleString()} funded)
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-3 pt-2 border-top text-muted" style={{ fontSize: 12 }}>
            <span>Real: <b className="text-success">{(userStats?.realUsers || 0).toLocaleString()}</b></span>
            <span>Spam/Unverified: <b className="text-danger">{(userStats?.spamOrSuspicious || 0).toLocaleString()}</b></span>
            <span>Disposable Mail: <b>{(userStats?.disposableEmail || 0).toLocaleString()}</b></span>
            <span>Active 24h / 30d: <b className="text-primary">{(userStats?.active24h || 0).toLocaleString()} / {(userStats?.active30d || 0).toLocaleString()}</b></span>
          </div>
        </div>
      </Col>
    </Row>
  );
}

export function ServicesStatsSection({ data }) {
  return (
    <Row className="g-3 align-items-stretch">
      <Col lg={5}>
        <WalletAmountStatsCard
          data={data?.all?.total?.amount || 0}
          successful={data?.all?.successful?.amount || 0}
          profit={data?.all?.successful?.profit || data?.all?.total?.profit || 0}
        />
      </Col>
      <Col lg={7}>
        <ServicesStatsCard data={data?.all ? data?.all : null} />
      </Col>
    </Row>
  );
}

const ServiceStatRow = ({ title, amount, count, profit, icon, iconClass = "bg-primary-dim" }) => {
  const profitNum = profit || 0;
  return (
    <li className="item d-flex align-items-center justify-content-between py-2 border-bottom border-light">
      <div className="info d-flex flex-column">
        <div className="title fw-medium text-dark" style={{ fontSize: 13 }}>{title}</div>
        <div className="count mt-1" style={{ fontSize: 13 }}>
          <span className="fw-bold">{formatter("NGN").format(amount ?? 0)}</span>{" "}
          <span className="text-soft small">({count ?? 0})</span>
        </div>
        <div className="mt-1">
          <span
            className="badge rounded-pill px-2 py-1"
            style={{
              background: profitNum > 0 ? "#ecfdf5" : profitNum < 0 ? "#fef2f2" : "#f1f5f9",
              color: profitNum > 0 ? "#059669" : profitNum < 0 ? "#dc2626" : "#64748b",
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            Profit: {profitNum > 0 ? "+" : ""}{formatter("NGN").format(profitNum)}
          </span>
        </div>
      </div>
      <Icon name={icon} className={`${iconClass} p-2 rounded`} style={{ fontSize: 20 }}></Icon>
    </li>
  );
};

export function AllServicesStats({ data, crypto, giftcard }) {
  // CRYPTO STATS
  const cryptoBuyAmount = crypto?.buy?.approved?.payable_amount + crypto?.buy?.partially_approved?.payable_amount || 0;
  const cryptoBuyCount = crypto?.buy?.approved?.count + crypto?.buy?.partially_approved?.count || 0;
  const cryptoBuyProfit = crypto?.buy?.approved?.profit || 0;

  const cryptoSellAmount =
    crypto?.sell?.approved?.payable_amount + crypto?.sell?.partially_approved?.payable_amount || 0;
  const cryptoSellCount = crypto?.sell?.approved?.count + crypto?.sell?.partially_approved?.count || 0;
  const cryptoSellProfit = crypto?.sell?.approved?.profit || 0;

  // GIFTCARD STATS
  const giftcardSellAmount =
    giftcard?.sell?.approved?.payable_amount + giftcard?.sell?.second_approval?.payable_amount || 0;
  const giftcardSellCount = giftcard?.sell?.approved?.count + giftcard?.sell?.second_approval?.count || 0;
  const giftcardSellProfit =
    (giftcard?.sell?.approved?.profit || 0) + (giftcard?.sell?.second_approval?.profit || 0);

  return (
    <Row className="g-3 align-items-stretch">
      <Col lg={6}>
        <Card className="h-100">
          <div className="card-inner">
            <div className="card-title-group mb-3">
              <div className="card-title">
                <h6 className="title">Telecom & Entertainment Services</h6>
              </div>
            </div>

            <ul className="nk-store-statistics list-unstyled mb-0">
              <ServiceStatRow
                title="Total Airtime Sold"
                amount={data?.airtime?.successful?.amount}
                count={data?.airtime?.successful?.count}
                profit={data?.airtime?.successful?.profit}
                icon="call"
                iconClass="bg-primary-dim"
              />
              <ServiceStatRow
                title="Total Data Sold"
                amount={data?.data?.successful?.amount}
                count={data?.data?.successful?.count}
                profit={data?.data?.successful?.profit}
                icon="signal"
                iconClass="bg-pink-dim"
              />
              <ServiceStatRow
                title="Total International Airtime Sold"
                amount={data?.["international-airtime"]?.successful?.amount}
                count={data?.["international-airtime"]?.successful?.count}
                profit={data?.["international-airtime"]?.successful?.profit}
                icon="globe"
                iconClass="bg-info-dim"
              />
              <ServiceStatRow
                title="Total International Data Sold"
                amount={data?.["international-data"]?.successful?.amount}
                count={data?.["international-data"]?.successful?.count}
                profit={data?.["international-data"]?.successful?.profit}
                icon="wifi"
                iconClass="bg-purple-dim"
              />
              <ServiceStatRow
                title="Total Betting Topup"
                amount={data?.betting?.successful?.amount}
                count={data?.betting?.successful?.count}
                profit={data?.betting?.successful?.profit}
                icon="activity"
                iconClass="bg-warning-dim"
              />
              <ServiceStatRow
                title="Total Cable TV Sold"
                amount={data?.tv?.successful?.amount}
                count={data?.tv?.successful?.count}
                profit={data?.tv?.successful?.profit}
                icon="monitor"
                iconClass="bg-secondary-dim"
              />
            </ul>
          </div>
        </Card>
      </Col>

      <Col lg={6}>
        <Card className="h-100">
          <div className="card-inner">
            <div className="card-title-group mb-3">
              <div className="card-title">
                <h6 className="title">Utilities, Digital Assets & Trade</h6>
              </div>
            </div>

            <ul className="nk-store-statistics list-unstyled mb-0">
              <ServiceStatRow
                title="Total Electricity Sold"
                amount={data?.electricity?.successful?.amount}
                count={data?.electricity?.successful?.count}
                profit={data?.electricity?.successful?.profit}
                icon="bulb"
                iconClass="bg-warning-dim"
              />
              <ServiceStatRow
                title="Total Education Sold"
                amount={data?.education?.successful?.amount}
                count={data?.education?.successful?.count}
                profit={data?.education?.successful?.profit}
                icon="book-read"
                iconClass="bg-info-dim"
              />
              <ServiceStatRow
                title="Total Giftcard Sales"
                amount={giftcardSellAmount}
                count={giftcardSellCount}
                profit={giftcardSellProfit}
                icon="gift"
                iconClass="bg-danger-dim"
              />
              <ServiceStatRow
                title="Total Crypto Sold"
                amount={cryptoSellAmount}
                count={cryptoSellCount}
                profit={cryptoSellProfit}
                icon="trend-down"
                iconClass="bg-purple-dim"
              />
              <ServiceStatRow
                title="Total Crypto Purchases"
                amount={cryptoBuyAmount}
                count={cryptoBuyCount}
                profit={cryptoBuyProfit}
                icon="trend-up"
                iconClass="bg-success-dim"
              />
            </ul>
          </div>
        </Card>
      </Col>
    </Row>
  );
}

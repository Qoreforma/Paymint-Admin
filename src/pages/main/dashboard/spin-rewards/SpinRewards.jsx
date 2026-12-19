import React, { useState } from "react";
import { Nav, NavItem, NavLink, TabContent, TabPane } from "reactstrap";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Icon,
} from "../../../../components/Component";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import RewardTiers from "./RewardTiers";
import QualificationRules from "./QualificationRules";
import SpinAnalytics from "./SpinAnalytics";
import PayoutQueue from "./PayoutQueue";
import {
  useGetAppSettings,
  useToggleRewardSystem,
} from "../../../../api/spinRewards";
import { usePermission } from "../../../../utils/usePermission";
import "./spin-rewards.css";

const SpinRewardsPage = () => {
  const { hasPermission } = usePermission();
  const [activeTab, setActiveTab] = useState("analytics");

  const { data: settingsData, isLoading: settingsLoading } = useGetAppSettings();
  const { mutate: toggleFlag, isLoading: isToggling } = useToggleRewardSystem();

  const isRewardSystemEnabled = settingsData?.data?.isRewardSystem ?? false;

  const handleToggle = () => {
    toggleFlag(!isRewardSystemEnabled);
  };

  return (
    <React.Fragment>
      <Head title="Spin & Win Reward System"></Head>
      <Content>
        {/* Page Header */}
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">Spin &amp; Win Rewards</BlockTitle>
              <BlockDes className="text-soft">
                <p>
                  Configure milestone-based reward tiers, odds-guaranteed spin wheels,
                  inspect win distributions, and monitor payout fulfillment.
                </p>
              </BlockDes>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        {/* Global Feature Flag Card */}
        <Block className="mb-4">
                <div
                  className={`card card-bordered p-3 ${isRewardSystemEnabled
                    ? "border-success bg-success-dim"
                    : "border-light bg-lighter"
                    }`}
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 h-auto">
                    <div style={{ flex: "1 1 240px" }}>
                      <div className="d-flex align-items-center gap-2 h-auto">
                        <span
                          className={`badge ${isRewardSystemEnabled ? "bg-success" : "bg-secondary"
                            }`}
                        >
                          {isRewardSystemEnabled ? "ACTIVE" : "INACTIVE"}
                        </span>
                        <h6 className="mb-0 fw-bold">Master Reward System Switch</h6>
                      </div>
                      <p className="text-muted fs-12px mt-1 mb-0">
                        {isRewardSystemEnabled
                          ? "The reward layer is currently live for qualifying users."
                          : "The reward layer is currently turned OFF. No user-facing tickets or notifications will be generated."}
                      </p>
                    </div>

                    {hasPermission("spin_rewards.toggle_flag") && (
                      <div className="custom-control custom-switch custom-control-lg flex-shrink-0">
                        <input
                          type="checkbox"
                          className="custom-control-input"
                          id="global-reward-toggle"
                          checked={isRewardSystemEnabled}
                          disabled={settingsLoading || isToggling}
                          onChange={handleToggle}
                        />
                        <label
                          className="custom-control-label"
                          htmlFor="global-reward-toggle"
                        >
                          {isToggling ? "Updating..." : isRewardSystemEnabled ? "Enabled" : "Disabled"}
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </Block>

              {/* Navigation Tabs */}
              <Nav tabs className="spin-tabs-nav mb-3">
                <NavItem>
                  <NavLink
                    className={activeTab === "analytics" ? "active" : ""}
                    onClick={() => setActiveTab("analytics")}
                    style={{ cursor: "pointer" }}
                  >
                    <Icon name="bar-chart" className="me-1"></Icon>
                    <span>Analytics</span>
                  </NavLink>
                </NavItem>
                <NavItem>
                  <NavLink
                    className={activeTab === "tiers" ? "active" : ""}
                    onClick={() => setActiveTab("tiers")}
                    style={{ cursor: "pointer" }}
                  >
                    <Icon name="target" className="me-1"></Icon>
                    <span>Reward Tiers & Wheels</span>
                  </NavLink>
                </NavItem>
                <NavItem>
                  <NavLink
                    className={activeTab === "rules" ? "active" : ""}
                    onClick={() => setActiveTab("rules")}
                    style={{ cursor: "pointer" }}
                  >
                    <Icon name="shield-check" className="me-1"></Icon>
                    <span>Qualification Rules</span>
                  </NavLink>
                </NavItem>
                <NavItem>
                  <NavLink
                    className={activeTab === "payouts" ? "active" : ""}
                    onClick={() => setActiveTab("payouts")}
                    style={{ cursor: "pointer" }}
                  >
                    <Icon name="money" className="me-1"></Icon>
                    <span>Payouts Queue</span>
                  </NavLink>
                </NavItem>
              </Nav>

              {/* Tab Content */}
              <Block>
                <TabContent activeTab={activeTab}>
                  <TabPane tabId="analytics">
                    <SpinAnalytics />
                  </TabPane>
                  <TabPane tabId="tiers">
                    <RewardTiers />
                  </TabPane>
                  <TabPane tabId="rules">
                    <QualificationRules />
                  </TabPane>
                  <TabPane tabId="payouts">
                    <PayoutQueue />
                  </TabPane>
                </TabContent>
              </Block>
      </Content>
    </React.Fragment>
  );
};

export default SpinRewardsPage;

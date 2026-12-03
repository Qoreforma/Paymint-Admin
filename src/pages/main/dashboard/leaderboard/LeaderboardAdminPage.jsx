import React, { useState } from "react";
import {
  Card,
  CardBody,
  Row,
  Col,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
  Badge,
  Spinner,
  Alert,
  Button,
} from "reactstrap";
import classnames from "classnames";
import { useRecoilValue } from "recoil";
import { userState } from "../../../../atoms/userState";
import { usePermission } from "../../../../utils/usePermission";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import {
  Block,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  BlockDes,
  BlockBetween,
  Icon,
} from "../../../../components/Component";
import {
  useGetLeaderboardConfig,
  useUpdateLeaderboardConfig,
  useGetSeasons,
  useUpdateSeasonConfig,
} from "../../../../api/leaderboard";
import SwitchesTab from "./SwitchesTab";
import ConfigForm from "./ConfigForm";
import SeasonsTab from "./SeasonsTab";
import AuditLogsTab from "./AuditLogsTab";
import RecalculateModal from "./RecalculateModal";
import "./leaderboard-admin.css";

const LeaderboardAdminPage = () => {
  const [activeTab, setActiveTab] = useState("switches");
  const [selectedSeasonIdForConfig, setSelectedSeasonIdForConfig] = useState(null);
  const [recalcModalSeason, setRecalcModalSeason] = useState(null);

  const user = useRecoilValue(userState);
  const { hasPermission } = usePermission();

  // Permission Guard matching backend:
  // Super Admin (* or adminLevel 1) or activity_rewards.manage / spin_rewards.manage_tiers / admin.update
  const isAuthorized =
    hasPermission("*") ||
    user?.adminLevel === 1 ||
    hasPermission("activity_rewards.manage") ||
    hasPermission("spin_rewards.manage_tiers") ||
    hasPermission("admin.update");

  // Global Template Config
  const {
    data: configData,
    isLoading: isConfigLoading,
    error: configError,
  } = useGetLeaderboardConfig();
  const { mutate: updateTemplateConfig, isLoading: isSavingTemplate } =
    useUpdateLeaderboardConfig();

  // Seasons
  const {
    data: seasons = [],
    isLoading: isSeasonsLoading,
    refetch: refetchSeasons,
  } = useGetSeasons();

  // Find active season or the season selected by user
  const activeSeason =
    seasons.find((s) => s.seasonId === selectedSeasonIdForConfig) ||
    seasons.find((s) => s.status === "active") ||
    seasons.find((s) => s.status === "scheduled") ||
    seasons[0];

  const {
    mutate: updateSeasonConfigMutation,
    isLoading: isSavingSeasonConfig,
  } = useUpdateSeasonConfig(activeSeason?.seasonId);

  const handleSaveTemplate = (updatedConfig) => {
    updateTemplateConfig(updatedConfig);
  };

  const handleSaveActiveSeasonConfig = (updatedConfig, alsoReassignLeagues) => {
    if (!activeSeason?.seasonId) return;
    updateSeasonConfigMutation({
      config: updatedConfig,
      alsoReassignLeagues,
    });
  };

  const handleSelectSeasonFromList = (seasonId) => {
    setSelectedSeasonIdForConfig(seasonId);
    setActiveTab("active-season");
  };

  if (!isAuthorized) {
    return (
      <Content>
        <Card className="card-bordered p-5 text-center mt-4">
          <Icon name="shield-alert" className="fs-48px text-danger mb-3" />
          <h5>Access Denied</h5>
          <p className="text-muted fs-13px">
            You do not have permission to view or manage Leaderboard & League configurations.
            Required permission: <code>Super Admin</code> or <code>activity_rewards.manage</code>.
          </p>
        </Card>
      </Content>
    );
  }

  const isMasterOn = Boolean(configData?.config?.isEnabled);
  const isScoringOn = Boolean(configData?.config?.scoringEnabled);

  return (
    <React.Fragment>
      <Head title="Leaderboard & Leagues Management" />
      <Content>
        <div className="leaderboard-admin-container">
          {/* Header */}
          <BlockHead size="sm">
            <BlockBetween>
              <BlockHeadContent>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-primary-dim text-primary fs-12px p-2 rounded">
                    <Icon name="award" className="fs-20px" />
                  </span>
                  <div>
                    <BlockTitle tag="h4">Leaderboard & Leagues Management</BlockTitle>
                    <BlockDes className="text-muted fs-12px">
                      Admin-defined seasons, real-time transaction scoring, multi-tier leagues, and prize liability management.
                    </BlockDes>
                  </div>
                </div>
              </BlockHeadContent>

              <BlockHeadContent>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-light text-dark border">
                    <span
                      className={`dot dot-${isMasterOn ? "success" : "danger"} me-1`}
                    ></span>
                    Visibility: {isMasterOn ? "Online" : "Hidden"}
                  </span>
                  <span className="badge bg-light text-dark border">
                    <span
                      className={`dot dot-${isScoringOn ? "success" : "warning"} me-1`}
                    ></span>
                    Scoring: {isScoringOn ? "Recording" : "Paused"}
                  </span>
                  {activeSeason && (
                    <span className="badge bg-primary-dim text-primary border">
                      Active: {activeSeason.title || activeSeason.seasonId}
                    </span>
                  )}
                </div>
              </BlockHeadContent>
            </BlockBetween>
          </BlockHead>

          {/* Navigation Tabs */}
          <Nav tabs className="nav-tabs-mb-icon mb-4">
            <NavItem>
              <NavLink
                className={classnames({ active: activeTab === "switches" })}
                onClick={() => setActiveTab("switches")}
                style={{ cursor: "pointer" }}
              >
                <Icon name="power" className="me-1" />
                <span>Switches</span>
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink
                className={classnames({ active: activeTab === "template" })}
                onClick={() => setActiveTab("template")}
                style={{ cursor: "pointer" }}
              >
                <Icon name="template" className="me-1" />
                <span>Default Template</span>
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink
                className={classnames({ active: activeTab === "active-season" })}
                onClick={() => setActiveTab("active-season")}
                style={{ cursor: "pointer" }}
              >
                <Icon name="calendar-check" className="me-1" />
                <span>
                  Active Season Config
                  {activeSeason?.requiresRecalc && (
                    <span className="badge bg-warning ms-1 text-dark fs-10px">Recalc</span>
                  )}
                </span>
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink
                className={classnames({ active: activeTab === "seasons" })}
                onClick={() => setActiveTab("seasons")}
                style={{ cursor: "pointer" }}
              >
                <Icon name="calendar" className="me-1" />
                <span>Seasons ({seasons.length})</span>
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink
                className={classnames({ active: activeTab === "audit-logs" })}
                onClick={() => setActiveTab("audit-logs")}
                style={{ cursor: "pointer" }}
              >
                <Icon name="file-text" className="me-1" />
                <span>Audit Log</span>
              </NavLink>
            </NavItem>
          </Nav>

          {/* Tab Content Panes */}
          <TabContent activeTab={activeTab}>
            {/* TAB 1: SWITCHES */}
            <TabPane tabId="switches">
              <SwitchesTab />
            </TabPane>

            {/* TAB 2: DEFAULT TEMPLATE */}
            <TabPane tabId="template">
              {isConfigLoading ? (
                <Card className="card-bordered p-4 text-center">
                  <Spinner color="primary" />
                  <div className="fs-13px text-muted mt-2">Loading default template...</div>
                </Card>
              ) : configError ? (
                <Alert color="danger">Failed to load template config: {configError.message}</Alert>
              ) : (
                <ConfigForm
                  initialConfig={configData?.config}
                  onSave={handleSaveTemplate}
                  isSaving={isSavingTemplate}
                  isActiveSeason={false}
                />
              )}
            </TabPane>

            {/* TAB 3: ACTIVE SEASON CONFIG */}
            <TabPane tabId="active-season">
              {isSeasonsLoading ? (
                <Card className="card-bordered p-4 text-center">
                  <Spinner color="primary" />
                  <div className="fs-13px text-muted mt-2">Loading active season config...</div>
                </Card>
              ) : !activeSeason ? (
                <Card className="card-bordered p-5 text-center">
                  <Icon name="calendar-cross" className="fs-36px text-muted mb-2" />
                  <h6>No Active Season Found</h6>
                  <p className="text-muted fs-13px mb-3">
                    There are no seasons currently scheduled or running. Create a season in the Seasons tab first.
                  </p>
                  <div>
                    <Button color="primary" size="sm" onClick={() => setActiveTab("seasons")}>
                      <Icon name="arrow-right" className="me-1" />
                      Go to Seasons Tab
                    </Button>
                  </div>
                </Card>
              ) : (
                <div>
                  {activeSeason.status !== "active" && activeSeason.status !== "scheduled" && (
                    <Alert color="info" className="d-flex align-items-center justify-content-between gap-2 mb-3 fs-12px">
                      <div>
                        <Icon name="info" className="me-1" />
                        You are viewing a <strong>{activeSeason.status?.replace(/_/g, " ")}</strong> season
                        (<code>{activeSeason.seasonId}</code>). To enable <strong>Auto-Start Next Monthly Season</strong>{" "}
                        for future months, update it under the <strong>Default Template</strong> tab.
                      </div>
                      <Button
                        color="primary"
                        size="sm"
                        outline
                        className="text-nowrap"
                        onClick={() => setActiveTab("template")}
                      >
                        Go to Default Template
                      </Button>
                    </Alert>
                  )}

                  {/* Season Selector Bar (if multiple seasons exist) */}
                  {seasons.length > 1 && (
                    <Card className="card-bordered mb-3">
                      <CardBody className="py-2 px-3 d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-2">
                          <span className="fs-12px fw-bold text-muted">Editing Season Config:</span>
                          <select
                            className="form-select form-select-sm"
                            style={{ width: "auto" }}
                            value={activeSeason.seasonId}
                            onChange={(e) => setSelectedSeasonIdForConfig(e.target.value)}
                          >
                            {seasons.map((s) => (
                              <option key={s.seasonId} value={s.seasonId}>
                                {s.title} ({s.status}) - v{s.configVersion || 1}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Badge color={activeSeason.status === "active" ? "success" : "light"} className="border">
                          Status: {activeSeason.status}
                        </Badge>
                      </CardBody>
                    </Card>
                  )}

                  <ConfigForm
                    key={activeSeason.seasonId}
                    initialConfig={activeSeason.config}
                    onSave={handleSaveActiveSeasonConfig}
                    isSaving={isSavingSeasonConfig}
                    isActiveSeason={true}
                    requiresRecalc={activeSeason.requiresRecalc}
                    onTriggerRecalc={() => setRecalcModalSeason(activeSeason)}
                  />
                </div>
              )}
            </TabPane>

            {/* TAB 4: SEASONS */}
            <TabPane tabId="seasons">
              <SeasonsTab onSelectSeasonForConfig={handleSelectSeasonFromList} />
            </TabPane>

            {/* TAB 5: AUDIT LOG */}
            <TabPane tabId="audit-logs">
              <AuditLogsTab />
            </TabPane>
          </TabContent>

          {/* Quick Recalculate Modal from Active Season Banner */}
          {recalcModalSeason && (
            <RecalculateModal
              isOpen={Boolean(recalcModalSeason)}
              toggle={() => setRecalcModalSeason(null)}
              season={recalcModalSeason}
              onRecalcStarted={() => {
                refetchSeasons();
                setRecalcModalSeason(null);
              }}
            />
          )}
        </div>
      </Content>
    </React.Fragment>
  );
};

export default LeaderboardAdminPage;

import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Row,
  Col,
  Button,
  Spinner,
  Alert,
  FormGroup,
  Label,
  Input,
} from "reactstrap";
import { Icon } from "../../../../components/Component";
import {
  useGetLeaderboardConfig,
  useUpdateLeaderboardConfig,
} from "../../../../api/leaderboard";

const SwitchesTab = () => {
  const { data: configData, isLoading, error } = useGetLeaderboardConfig();
  const { mutate: updateConfig, isLoading: isUpdating } = useUpdateLeaderboardConfig();

  const [isEnabled, setIsEnabled] = useState(false);
  const [scoringEnabled, setScoringEnabled] = useState(false);

  useEffect(() => {
    if (configData?.config) {
      setIsEnabled(Boolean(configData.config.isEnabled));
      setScoringEnabled(Boolean(configData.config.scoringEnabled));
    }
  }, [configData]);

  const handleSave = () => {
    updateConfig({
      isEnabled,
      scoringEnabled,
    });
  };

  const isScoringOff = !scoringEnabled;
  const isMasterOnScoringOff = isEnabled && !scoringEnabled;

  if (isLoading) {
    return (
      <Card className="card-bordered p-4 text-center">
        <Spinner color="primary" />
        <div className="fs-13px text-muted mt-2">Loading switch configurations...</div>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert color="danger" className="d-flex align-items-center gap-2">
        <Icon name="alert-circle" className="fs-18px" />
        <div>Failed to load switches: {error?.message || "Unknown error"}</div>
      </Alert>
    );
  }

  return (
    <div className="switches-tab-wrapper">
      {/* Dynamic Warning Banners */}
      {isMasterOnScoringOff ? (
        <Alert color="danger" className="d-flex align-items-start gap-2 mb-3">
          <Icon name="alert-triangle" className="fs-18px mt-1 flex-shrink-0" />
          <div>
            <strong>Leaderboard is Visible While Scoring is Disabled!</strong>
            <p className="mb-0 fs-12px mt-1">
              End-users can see active leaderboard rankings in the mobile app and web portal, but points scoring
              is turned off. Customers will observe frozen rankings that do not reflect their transactions.
            </p>
          </div>
        </Alert>
      ) : isScoringOff ? (
        <Alert color="warning" className="d-flex align-items-start gap-2 mb-3">
          <Icon name="alert-circle" className="fs-18px mt-1 flex-shrink-0" />
          <div>
            <strong>Scoring Engine is Paused</strong>
            <p className="mb-0 fs-12px mt-1">
              No points or participant scores are being recorded for active seasons. Payment hooks immediately
              no-op with zero database reads or writes.
            </p>
          </div>
        </Alert>
      ) : null}

      {/* Switch Cards */}
      <Row className="g-3 mb-4">
        <Col md="6">
          <Card className="card-bordered h-100">
            <CardBody>
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <h6 className="card-title mb-1 d-flex align-items-center gap-2">
                    <Icon name="eye" className="text-primary" />
                    Master Leaderboard Switch
                  </h6>
                  <p className="fs-12px text-muted mb-0">
                    Controls customer-facing visibility across all platforms.
                  </p>
                </div>
                <div className="custom-control custom-switch custom-control-lg">
                  <Input
                    type="checkbox"
                    className="custom-control-input"
                    id="masterToggle"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                  />
                  <Label className="custom-control-label" htmlFor="masterToggle"></Label>
                </div>
              </div>
              <div className="bg-light p-2 rounded fs-12px text-secondary mt-3">
                <strong>Plain Explanation:</strong> When switched ON, eligible end users can view leaderboard
                standings, prize leagues, and category rankings on mobile and web. When switched OFF, the
                leaderboard UI is hidden entirely from users.
              </div>
            </CardBody>
          </Card>
        </Col>

        <Col md="6">
          <Card className="card-bordered h-100">
            <CardBody>
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <h6 className="card-title mb-1 d-flex align-items-center gap-2">
                    <Icon name="activity" className="text-success" />
                    Live Scoring Engine Switch
                  </h6>
                  <p className="fs-12px text-muted mb-0">
                    Controls non-blocking points recording on payment paths.
                  </p>
                </div>
                <div className="custom-control custom-switch custom-control-lg">
                  <Input
                    type="checkbox"
                    className="custom-control-input"
                    id="scoringToggle"
                    checked={scoringEnabled}
                    onChange={(e) => setScoringEnabled(e.target.checked)}
                  />
                  <Label className="custom-control-label" htmlFor="scoringToggle"></Label>
                </div>
              </div>
              <div className="bg-light p-2 rounded fs-12px text-secondary mt-3">
                <strong>Plain Explanation:</strong> When switched ON, successful utility transactions (Airtime,
                Data, Cable, Electricity, Airtime E-Pin, Education) accumulate points toward active season
                rankings. When switched OFF, payment hooks immediately exit without database access.
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* 30-Second Cache Propagation Notice */}
      <div className="switch-notice-card d-flex align-items-center gap-3 mb-4">
        <Icon name="clock" className="fs-22px text-primary flex-shrink-0" />
        <div className="fs-12px text-muted">
          <strong className="text-dark">Propagation Notice:</strong> Changes to switches take up to 30 seconds
          to reach all payment processing servers. API servers cache configuration state in memory with a
          30-second TTL to guarantee zero latency penalty on money paths.
        </div>
      </div>

      {/* Save Button */}
      <div className="d-flex justify-content-end">
        <Button
          color="primary"
          onClick={handleSave}
          disabled={isUpdating}
          className="d-flex align-items-center gap-1"
        >
          {isUpdating ? <Spinner size="sm" /> : <Icon name="check" />}
          <span>Save Switch Settings</span>
        </Button>
      </div>
    </div>
  );
};

export default SwitchesTab;

import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { Badge, DropdownMenu, DropdownToggle, UncontrolledDropdown } from "reactstrap";
import { useGetPendingTier3KycBadge } from "../../../../api/kyc";
import { Icon } from "../../../../components/Component";
import { usePermission } from "../../../../utils/usePermission";
import { formatDateWithTime } from "../../../../utils/Utils";

const KycDropdown = () => {
  const { hasPermission } = usePermission();
  const canViewKyc = hasPermission("users.view");

  const { data: pendingRes } = useGetPendingTier3KycBadge(canViewKyc);

  const submissions = useMemo(() => {
    if (Array.isArray(pendingRes?.data)) return pendingRes.data;
    if (Array.isArray(pendingRes?.data?.submissions)) return pendingRes.data.submissions;
    if (Array.isArray(pendingRes?.data?.users)) return pendingRes.data.users;
    return [];
  }, [pendingRes]);

  const pendingCount = useMemo(() => {
    return (
      pendingRes?.pagination?.total ??
      pendingRes?.data?.pagination?.total ??
      submissions.length
    );
  }, [pendingRes, submissions.length]);

  if (!canViewKyc) {
    return null;
  }

  return (
    <UncontrolledDropdown>
      <DropdownToggle
        tag="a"
        href="#dropdown"
        onClick={(ev) => ev.preventDefault()}
        className="nk-quick-nav-icon position-relative"
        title={
          pendingCount > 0
            ? `${pendingCount} pending Tier 3 KYC verification(s)`
            : "KYC Verifications"
        }
      >
        <div
          className={`icon-status ${
            pendingCount > 0 ? "icon-status-danger" : "icon-status-na"
          }`}
        >
          <Icon name="shield-check"></Icon>
        </div>
      </DropdownToggle>
      <DropdownMenu end className="dropdown-menu-md">
        <div className="dropdown-head d-flex justify-content-between align-items-center">
          <span className="sub-title nk-dropdown-title">KYC Verifications</span>
          {pendingCount > 0 && (
            <Badge color="danger" pill>
              {pendingCount} Pending
            </Badge>
          )}
        </div>
        <div className="dropdown-body">
          {pendingCount === 0 ? (
            <div className="text-center py-3 px-2 text-muted fs-12px">
              No pending Tier 3 KYC requests.
            </div>
          ) : (
            <ul className="chat-list">
              {submissions.slice(0, 5).map((item) => {
                const userId = item?._id || item?.id;
                const fullName = `${item?.firstname || ""} ${item?.lastname || ""}`.trim() || item?.email;
                const submittedAt = item?.tier3Kyc?.submittedAt;
                return (
                  <li className="ms-1" key={userId || item?.email}>
                    <Link to="/kyc-verifications" className="chat-link">
                      <div className="chat-info d-flex justify-content-between align-items-center w-100">
                        <div className="overflow-hidden me-2">
                          <div className="fw-medium text-dark text-truncate">
                            {fullName}
                          </div>
                          <div className="fs-11px text-soft text-truncate">
                            {submittedAt
                              ? `Submitted ${formatDateWithTime(submittedAt)}`
                              : item?.email}
                          </div>
                        </div>
                        <Badge color="warning" className="badge-dim flex-shrink-0">
                          Review
                        </Badge>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="dropdown-foot center border-top py-2">
          <Link to="/kyc-verifications" className="fs-12px text-primary fw-medium">
            Open KYC Queue &rarr;
          </Link>
        </div>
      </DropdownMenu>
    </UncontrolledDropdown>
  );
};

export default KycDropdown;

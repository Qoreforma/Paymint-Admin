import "./richtext.css";

import React, { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import {
  Card,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Modal,
  ModalBody,
  ModalHeader,
  ModalFooter,
  Nav,
  NavItem,
  NavLink,
  UncontrolledDropdown,
  Badge,
} from "reactstrap";
import {
  useCreateAnnouncement,
  useDeleteAnnouncement,
  useDispatchAnnouncement,
  useEditAnnouncement,
  useGetAnnouncement,
  useRestoreAnnouncement,
} from "../../../../api/announcement";
import {
  Block,
  BlockBetween,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  Col,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
  PaginationComponent,
  Row,
  RSelect,
} from "../../../../components/Component";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import { formatDateWithHyphen, formatDateWithTime, truncateText } from "../../../../utils/Utils";
import LoadingSpinner from "../../../components/spinner";
import Search from "../tables/Search";
import SortToolTip from "../tables/SortTooltip";
import AddModal from "./AddModal";
import SchedulesTab from "./SchedulesTab";
import GuardrailsModal from "./GuardrailsModal";
import { usePermission } from "../../../../utils/usePermission";

const FilterOptions = [
  { value: "pending", label: "Pending" },
  { value: "sent", label: "Sent" },
  { value: "failed", label: "Failed" },
];

const AnnouncementPage = () => {
  const { hasPermission } = usePermission();
  const [searchParams, setSearchParams] = useSearchParams();

  const [editedId, setEditedId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  const itemsPerPage = searchParams.get("limit") ?? 100;
  const currentPage = searchParams.get("page") ?? 1;
  const status = searchParams.get("status") ?? "";
  const type = searchParams.get("type") ?? undefined;

  const { isLoading, data } = useGetAnnouncement(currentPage, itemsPerPage, status);
  const { mutate: createAnnouncement } = useCreateAnnouncement();
  const { mutate: editAnnouncement } = useEditAnnouncement(editedId);
  const { mutate: deleteAnnouncement } = useDeleteAnnouncement(editedId);
  const { mutate: restoreAnnoucement } = useRestoreAnnouncement(editedId);
  const { mutate: dispatchAnnoucement } = useDispatchAnnouncement(editedId);

  // console.log(data);
  const [sm, updateSm] = useState(false);
  const activeTab = searchParams.get("tab") === "schedules" ? "schedules" : "announcements";
  const [scheduleCreateOpen, setScheduleCreateOpen] = useState(false);
  const [guardrailsModalOpen, setGuardrailsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    _id: null,
    title: "",
    body: "",
    target: "",
    type: "",
    userCount: "",
    channels: [],
    users: [],
    failedNote: "",
    dispatchDate: "",
    dateCreated: "",
    status: "",
    isPersonalised: false,
    bypassClashGuard: false,
    nextBatchAt: null,
    batchProgress: null,
  });
  const [view, setView] = useState({
    edit: false,
    add: false,
    details: false,
  });
  const [onSearch, setonSearch] = useState(false);
  const [filters, setfilters] = useState({});
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  // function to close the form modal
  const onFormCancel = () => {
    setView({ edit: false, add: false, details: false });
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      _id: null,
      title: "",
      body: "",
      target: "",
      type: "",
      userCount: "",
      channels: [],
      users: [],
      failedNote: "",
      dispatchDate: "",
      dateCreated: "",
      status: "",
      isPersonalised: false,
      bypassClashGuard: false,
      nextBatchAt: null,
      batchProgress: null,
    });
    // reset({});
  };

  // function that loads the want to editted data
  const onEditClick = (id) => {
    data?.data?.forEach((item) => {
      if (item?._id === id) {
        setFormData({
          _id: item?._id || null,
          title: item?.title,
          body: item?.body,
          status: item?.status,
          target: item?.target,
          type: item?.type || "",
          userCount: item?.userCount,
          users: item?.users,
          isImmediate: item?.isImmediate,
          isPersonalised: item?.isPersonalised || false,
          bypassClashGuard: item?.bypassClashGuard || false,
          failedNote: item?.failedNote ? item?.failedNote : "No note",
          channels: item?.channels,
          dateCreated: item?.createdAt,
          dispatchDate: item?.dispatchTime,
          nextBatchAt: item?.nextBatchAt || null,
          batchProgress: item?.batchProgress || null,
        });
      }
    });
    setEditedId(id);
  };

  // Handle delete confirmation
  const handleDeleteClick = (item) => {
    setItemToDelete(item);
    setDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (itemToDelete) {
      setEditedId(itemToDelete._id);
      deleteAnnouncement();
      setDeleteConfirm(false);
      setItemToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirm(false);
    setItemToDelete(null);
  };

  //paginate
  const paginate = (pageNumber) => {
    setSearchParams((searchParams) => {
      searchParams.set("page", pageNumber);
      return searchParams;
    });
  };
  // function to filter catelog
  const onFilterChange = (e) => {
    setSearchText(e.target.value);
  };

  // function to filter data
  const filterData = useCallback(() => {
    const newParams = new URLSearchParams(location.search);
    Object.entries(filters).forEach(([key, value]) => {
      newParams.set(key, value);
    });
    setSearchParams(newParams);
  }, [filters]);

  // function to clear filter
  const clearFilter = () => {
    setSearchParams({});
    setfilters(null);
  };

  // toggle function to view product details
  const toggle = (type) => {
    setView({
      edit: type === "edit" ? true : false,
      add: type === "add" ? true : false,
      details: type === "details" ? true : false,
    });
  };

  const statusColor = useCallback((status) => {
    if (status === "pending") {
      return "warning";
    } else if (status === "sent") {
      return "success";
    } else if (status === "dispatching") {
      return "info";
    } else {
      return "danger";
    }
  }, []);

  useEffect(() => {
    reset(formData);
  }, [formData, reset]);

  //scroll off when sidebar shows
  useEffect(() => {
    view.add ? document.body.classList.add("toggle-shown") : document.body.classList.remove("toggle-shown");
  }, [view.add]);

  return (
    <React.Fragment>
      <Head title="Announcement"></Head>
      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle tag="h3" page>
                Announcements{" "}
              </BlockTitle>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="toggle-wrap nk-block-tools-toggle">
                <Button
                  className={`btn-icon btn-trigger toggle-expand me-n1 ${sm ? "active" : ""}`}
                  onClick={() => updateSm(!sm)}
                >
                  <Icon name="menu-alt-r"></Icon>
                </Button>
                <div className="toggle-expand-content" style={{ display: sm ? "block" : "none" }}>
                  <ul className="nk-block-tools g-3">
                    {hasPermission("alerts.view") && (
                      <li className="nk-block-tools-opt">
                        <Button
                          color="light"
                          outline
                          onClick={() => setGuardrailsModalOpen(true)}
                        >
                          <Icon name="shield-check"></Icon>
                          <span>Push Guardrails</span>
                        </Button>
                      </li>
                    )}
                    {hasPermission("alerts.create") && (
                      <li className="nk-block-tools-opt">
                        {activeTab === "schedules" ? (
                          <Button color="primary" onClick={() => setScheduleCreateOpen(true)}>
                            <Icon name="plus"></Icon>
                            <span>Create Schedule</span>
                          </Button>
                        ) : (
                          <Button color="primary" onClick={() => toggle("add")}>
                            <Icon name="plus"></Icon>
                            <span>Create Announcement</span>
                          </Button>
                        )}
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          <Nav tabs className="mb-3">
            <NavItem>
              <NavLink
                href="#announcements"
                className={activeTab === "announcements" ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete("tab");
                    return next;
                  });
                }}
              >
                <Icon name="bell" className="me-1" />
                All Announcements
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink
                href="#schedules"
                className={activeTab === "schedules" ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.set("tab", "schedules");
                    return next;
                  });
                }}
              >
                <Icon name="clock" className="me-1" />
                Automated Schedules
              </NavLink>
            </NavItem>
          </Nav>

          {activeTab === "schedules" ? (
            <SchedulesTab
              hasPermission={hasPermission}
              createModalOpen={scheduleCreateOpen}
              onCloseCreateModal={() => setScheduleCreateOpen(false)}
            />
          ) : (
          <Card>
            <div className="card-inner border-bottom">
              <div className="card-title-group">
                <div className="card-title">
                  <h5 className="title">All Annoucements</h5>
                </div>
                <div className="card-tools me-n1">
                  <ul className="btn-toolbar gx-1">
                    <li>
                      <Button
                        href="#search"
                        onClick={(ev) => {
                          ev.preventDefault();
                          setonSearch(true);
                        }}
                        className="btn-icon search-toggle toggle-search"
                      >
                        <Icon name="search"></Icon>
                      </Button>
                    </li>
                    <li className="btn-toolbar-sep"></li>
                    <li>
                      <UncontrolledDropdown>
                        <DropdownToggle tag="a" className="btn btn-trigger btn-icon dropdown-toggle">
                          <div className="dot dot-primary"></div>
                          <Icon name="filter-alt"></Icon>
                        </DropdownToggle>
                        <DropdownMenu end className="filter-wg dropdown-menu-xl" style={{ overflow: "visible" }}>
                          <div className="dropdown-head">
                            <span className="sub-title dropdown-title">Advanced Filter</span>
                          </div>
                          <div className="dropdown-body dropdown-body-rg">
                            <Row className="gx-6 gy-4">
                              <Col size="12">
                                <div className="form-group">
                                  <label className="overline-title overline-title-alt">Type</label>

                                  <RSelect
                                    options={FilterOptions}
                                    placeholder="Select status"
                                    value={filters.status && { label: filters.status, value: filters.status }}
                                    isSearchable={false}
                                    onChange={(e) => setfilters({ ...filters, status: e.value })}
                                  />
                                </div>
                              </Col>
                              <Col size="12">
                                <div className="form-group">
                                  <Button type="button" onClick={filterData} className="btn btn-secondary ">
                                    Filter
                                  </Button>
                                </div>
                              </Col>
                            </Row>
                          </div>
                          <div className="dropdown-foot between">
                            <a
                              href="#reset"
                              onClick={(ev) => {
                                ev.preventDefault();
                                clearFilter();
                                setfilters({});
                              }}
                              className="clickable"
                            >
                              Reset Filter
                            </a>
                          </div>
                        </DropdownMenu>
                      </UncontrolledDropdown>
                    </li>
                    <li>
                      <UncontrolledDropdown>
                        <DropdownToggle tag="a" className="btn btn-trigger btn-icon dropdown-toggle">
                          <Icon name="setting"></Icon>
                        </DropdownToggle>
                        <DropdownMenu end className="dropdown-menu-xs">
                          <SortToolTip />
                        </DropdownMenu>
                      </UncontrolledDropdown>
                    </li>
                  </ul>
                </div>
                {/* Search component */}
                <Search onSearch={onSearch} setonSearch={setonSearch} placeholder="hotel name" />
              </div>
            </div>
            <div className="card-inner-group">
              <div className="card-inner p-0">
                {isLoading ? (
                  <LoadingSpinner />
                ) : data?.pagination?.total > 0 ? (
                  <>
                    <DataTableBody className="is-compact">
                      <DataTableHead className="tb-tnx-head bg-white fw-bold text-secondary">
                        <DataTableRow>
                          <span className="tb-tnx-head bg-white text-secondary">Title</span>
                        </DataTableRow>
                        <DataTableRow size="md">
                          <span className="tb-tnx-head bg-white text-secondary">Creator</span>
                        </DataTableRow>
                        <DataTableRow size="md">
                          <span className="tb-tnx-head bg-white text-secondary">Channel</span>
                        </DataTableRow>
                        <DataTableRow size="md">
                          <span className="tb-tnx-head bg-white text-secondary">Target</span>
                        </DataTableRow>
                        <DataTableRow size="md">
                          <span className="tb-tnx-head bg-white text-secondary">Target Count</span>
                        </DataTableRow>
                        <DataTableRow size="md">
                          <span className="tb-tnx-head bg-white text-secondary">Date Dispatch</span>
                        </DataTableRow>
                        <DataTableRow>
                          <span className="tb-tnx-head bg-white text-secondary">Status</span>
                        </DataTableRow>

                        <DataTableRow className="nk-tb-col-tools">
                          <ul className="nk-tb-actions gx-1 my-n1">
                            <li className="me-n1">
                              <UncontrolledDropdown>
                                <DropdownToggle
                                  tag="a"
                                  href="#toggle"
                                  onClick={(ev) => ev.preventDefault()}
                                  className="dropdown-toggle btn btn-icon btn-trigger disabled"
                                >
                                  <Icon name="more-h"></Icon>
                                </DropdownToggle>
                              </UncontrolledDropdown>
                            </li>
                          </ul>
                        </DataTableRow>
                      </DataTableHead>
                      {data?.data?.map((item) => {
                        return (
                          <DataTableItem key={item?._id} className="text-secondary">
                            <DataTableRow className="text-primary fw-bold">
                              <span className="title">{item?.title}</span>
                            </DataTableRow>
                            <DataTableRow size="md">
                              <span className="tb-lead ccap">
                                {truncateText(`${item?.creatorId?.firstName} ${item?.creatorId?.lastName}`, 5)}{" "}
                              </span>
                            </DataTableRow>

                            <DataTableRow size="md">
                              <span className="text-capitalize">
                                {item?.channels?.join(", ")?.replaceAll("_", " ")}
                              </span>
                            </DataTableRow>
                            <DataTableRow size="md">
                              <span className="text-capitalize"> {item?.target}</span>
                            </DataTableRow>
                            <DataTableRow size="md">
                              <span>{item?.userCount}</span>
                            </DataTableRow>
                            <DataTableRow size="md">
                              <span className="text-capitalize"> {formatDateWithHyphen(item?.dispatchTime)}</span>
                            </DataTableRow>

                            <DataTableRow>
                              <Badge
                                className="badge-sm badge-dot has-bg d-sm-inline-flex"
                                color={statusColor(item?.status)}
                              >
                                <span className="ccap">{item?.status}</span>
                              </Badge>
                            </DataTableRow>
                            <DataTableRow className="tb-odr-action">
                              <div className="tb-odr-btns d-md-inline">
                                <Button
                                  color="primary"
                                  className="btn-sm"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    onEditClick(item?._id);
                                    toggle("details");
                                  }}
                                >
                                  View
                                </Button>

                                <UncontrolledDropdown>
                                  <DropdownToggle
                                    tag="a"
                                    href="#more"
                                    onClick={(ev) => ev.preventDefault()}
                                    className="text-soft dropdown-toggle btn btn-icon btn-trigger ms-1"
                                  >
                                    <Icon name="more-h"></Icon>
                                  </DropdownToggle>
                                  <DropdownMenu end>
                                    <ul className="link-list-plain">
                                      {hasPermission("alerts.update") && (
                                        <>
                                          <li>
                                            <DropdownItem
                                              tag="a"
                                              href="#edit"
                                              onClick={(ev) => {
                                                ev.preventDefault();
                                                ev.stopPropagation();
                                                onEditClick(item?._id);
                                                toggle("edit");
                                              }}
                                            >
                                              <Icon name="pen2"></Icon>
                                              <span>Edit</span>
                                            </DropdownItem>
                                          </li>

                                          <li>
                                            <DropdownItem
                                              tag="a"
                                              href="#edit"
                                              onClick={(ev) => {
                                                ev.preventDefault();
                                                ev.stopPropagation();
                                                setEditedId(item?._id);
                                                dispatchAnnoucement();
                                              }}
                                            >
                                              <Icon name="send-alt"></Icon>
                                              <span>Dispatch</span>
                                            </DropdownItem>
                                          </li>
                                        </>
                                      )}
                                      {hasPermission("alerts.delete") && (
                                        <li>
                                          <DropdownItem
                                            tag="a"
                                            href="#edit"
                                            onClick={(ev) => {
                                              ev.preventDefault();
                                              ev.stopPropagation();
                                              handleDeleteClick(item);
                                            }}
                                          >
                                            <Icon name="trash" className="text-danger"></Icon>
                                            <span className="text-danger">Delete</span>
                                          </DropdownItem>
                                        </li>
                                      )}
                                    </ul>
                                  </DropdownMenu>
                                </UncontrolledDropdown>
                              </div>
                            </DataTableRow>
                          </DataTableItem>
                        );
                      })}
                    </DataTableBody>
                    <div className="card-inner">
                      {data?.pagination?.total > 0 && (
                        <PaginationComponent
                          itemPerPage={itemsPerPage}
                          totalItems={data?.pagination?.total}
                          paginate={paginate}
                          currentPage={Number(currentPage)}
                        />
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center" style={{ paddingBlock: "1rem" }}>
                    <span className="text-silent">No data record found</span>
                  </div>
                )}
              </div>
            </div>
          </Card>
          )}
        </Block>

        {/* Delete Confirmation Modal */}
        <Modal isOpen={deleteConfirm} toggle={handleCancelDelete} className="modal-dialog-centered">
          <ModalBody>
            <a
              href="#cancel"
              onClick={(ev) => {
                ev.preventDefault();
                handleCancelDelete();
              }}
              className="close"
            >
              <Icon name="cross-sm"></Icon>
            </a>
            <div className="p-2">
              <h5 className="title"> Confirm</h5>

              <p>Are you sure you want to delete this announcement?</p>
              <div className="mt-4">
                <Row className="gy-3">
                  <Col size="12">
                    <ul className="align-center flex-wrap flex-sm-nowrap gx-4 gy-2">
                      <li>
                        <Button onClick={handleConfirmDelete} color="primary" size="md">
                          Proceed
                        </Button>
                      </li>
                      <li>
                        <a
                          href="#cancel"
                          onClick={(ev) => {
                            ev.preventDefault();
                            handleCancelDelete();
                          }}
                          className="link link-light"
                        >
                          Cancel
                        </a>
                      </li>
                    </ul>
                  </Col>
                </Row>
              </div>
            </div>
          </ModalBody>
        </Modal>

        <Modal isOpen={view.details} toggle={() => onFormCancel()} className="modal-dialog-centered" size="lg">
          <ModalBody>
            <a href="#cancel" className="close">
              {" "}
              <Icon
                name="cross-sm"
                onClick={(ev) => {
                  ev.preventDefault();
                  onFormCancel();
                }}
              ></Icon>
            </a>
            <div className="nk-modal-head">
              <h4 className="nk-modal-title title">Details</h4>
            </div>
            <div className="nk-tnx-details mt-sm-3">
              <Row className="gy-2">
                <Col lg={4}>
                  <span className="sub-text">Title</span>
                  <span className="caption-text text-primary">{formData.title}</span>
                </Col>
                <Col lg={4}>
                  <span className="sub-text">Personalised</span>
                  <Badge
                    className="badge-sm badge-dot has-bg  d-sm-inline-flex"
                    color={formData.isPersonalised ? "success" : "secondary"}
                  >
                    <span className="ccap">{formData.isPersonalised ? "Yes" : "No"}</span>
                  </Badge>
                </Col>
                <Col lg={12}>
                  <span className="sub-text">Body</span>
                  <div className="rich-text" dangerouslySetInnerHTML={{ __html: formData.body }} />
                </Col>
                <Col lg={4}>
                  <span className="sub-text">Target</span>
                  <span className="caption-text ccap">{formData.target}</span>
                </Col>
                <Col lg={4}>
                  <span className="sub-text">Target Count</span>
                  <span className="caption-text">{formData.userCount}</span>
                </Col>
                <Col lg={4}>
                  <span className="sub-text">Status</span>
                  <Badge className="badge-sm badge-dot has-bg d-sm-inline-flex" color={statusColor(formData.status)}>
                    <span className="ccap">{formData.status}</span>
                  </Badge>
                </Col>
                <Col lg={4}>
                  <span className="sub-text">Channels</span>
                  <span className="caption-text">
                    {formData?.channels?.map((item, index) => (
                      <span key={index} className="text-capitalize">
                        {item?.replaceAll("_", " ")}
                        {index !== formData?.channels?.length - 1 && ","}{" "}
                      </span>
                    ))}
                  </span>
                </Col>
                {formData.type && (
                  <Col lg={4}>
                    <span className="sub-text">Push Type</span>
                    <span className="caption-text text-capitalize">{formData.type.replaceAll("_", " ")}</span>
                  </Col>
                )}
                <Col lg={4}>
                  <span className="sub-text">Date created</span>
                  <span className="caption-text">{formatDateWithHyphen(formData.dateCreated)}</span>
                </Col>
                <Col lg={4}>
                  <span className="sub-text">Dispatch date</span>
                  <span className="caption-text">
                    {formData.dispatchDate ? formatDateWithHyphen(formData.dispatchDate) : "Not scheduled"}
                  </span>
                </Col>
                {formData.nextBatchAt && (
                  <Col lg={4}>
                    <span className="sub-text">Next Batch At</span>
                    <span className="caption-text">{formatDateWithHyphen(formData.nextBatchAt)}</span>
                  </Col>
                )}
              </Row>

              {/* Batch Progress Section */}
              {formData.batchProgress && Object.keys(formData.batchProgress).length > 0 && (
                <>
                  <h6 className="mt-3 mb-2">Batch Progress</h6>
                  <Row className="gy-2">
                    {Object.entries(formData.batchProgress).map(([channel, progress]) => (
                      <Col lg={12} key={channel}>
                        <div className="card border p-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="sub-text text-uppercase fw-bold">{channel}</span>
                            <Badge color={progress.completed ? "success" : "warning"}>
                              {progress.completed ? "Completed" : "In Progress"}
                            </Badge>
                          </div>
                          <Row>
                            <Col size="4">
                              <span className="sub-text">Total</span>
                              <span className="caption-text d-block">{progress.total}</span>
                            </Col>
                            <Col size="4">
                              <span className="sub-text">Sent</span>
                              <span className="caption-text d-block text-success">{progress.sent}</span>
                            </Col>
                            <Col size="4">
                              <span className="sub-text">Failed</span>
                              <span className="caption-text d-block text-danger">{progress.failed}</span>
                            </Col>
                          </Row>
                          <div className="mt-2">
                            <div className="progress" style={{ height: "8px" }}>
                              <div
                                className="progress-bar bg-success"
                                style={{
                                  width: `${progress.total > 0 ? (progress.sent / progress.total) * 100 : 0}%`,
                                }}
                              ></div>
                              {progress.failed > 0 && (
                                <div
                                  className="progress-bar bg-danger"
                                  style={{
                                    width: `${progress.total > 0 ? (progress.failed / progress.total) * 100 : 0}%`,
                                  }}
                                ></div>
                              )}
                            </div>
                            <small className="text-muted">
                              {progress.total > 0
                                ? `${Math.round(((progress.sent + progress.failed) / progress.total) * 100)}% complete`
                                : "0% complete"}
                            </small>
                          </div>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </>
              )}
            </div>
          </ModalBody>
        </Modal>

        <AddModal
          closeModal={onFormCancel}
          formData={formData}
          modal={view.add || view.edit}
          isEdit={view.edit}
          createFunction={createAnnouncement}
          editFunction={editAnnouncement}
        />

        <GuardrailsModal
          modal={guardrailsModalOpen}
          closeModal={() => setGuardrailsModalOpen(false)}
          canEdit={hasPermission("alerts.update")}
        />
      </Content>
    </React.Fragment>
  );
};

export default AnnouncementPage;

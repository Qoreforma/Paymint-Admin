import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Badge,
  Card,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  UncontrolledDropdown,
} from "reactstrap";
import {
  useDeleteBanners,
  useGetBanners,
  useReorderBanners,
  useToggleBanners,
} from "../../../../api/banners";
import {
  Block,
  BlockBetween,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
  PaginationComponent,
} from "../../../../components/Component";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import { formatDateWithHyphen } from "../../../../utils/Utils";
import { usePermission } from "../../../../utils/usePermission";
import LoadingSpinner from "../../../components/spinner";
import Search from "../tables/Search";
import AddBanner from "./add-banner";
import ReorderBanners from "./reorder-banners";
import {
  BANNER_AUDIENCES,
  BANNER_PLACEMENTS,
  BANNER_PRIORITIES,
  BANNER_STATUSES,
  BANNER_TYPES,
  getBadgeColor,
  getLabel,
} from "./bannerConstants";

const BannersPage = () => {
  const { hasPermission } = usePermission();

  const [searchParams, setSearchParams] = useSearchParams();
  const itemsPerPage = Number(searchParams.get("limit") ?? 20);
  const currentPage = Number(searchParams.get("page") ?? 1);
  const search = searchParams.get("search") ?? "";
  const statusFilter = searchParams.get("status") ?? "";
  const typeFilter = searchParams.get("type") ?? "";
  const placementFilter = searchParams.get("placement") ?? "";

  const { isLoading, data } = useGetBanners({
    page: currentPage,
    limit: itemsPerPage,
    search,
    status: statusFilter,
    type: typeFilter,
    placement: placementFilter,
  });

  const { mutate: deleteBanner } = useDeleteBanners();
  const { mutate: updateStatus } = useToggleBanners();
  const { mutate: reorderBanners } = useReorderBanners();

  const [selectedBanner, setSelectedBanner] = useState(null);
  const [banners, setBanners] = useState([]);
  const [reorderModal, setReorderModal] = useState(false);

  const { data: reorderData } = useGetBanners({
    page: 1,
    limit: 100,
    enabled: reorderModal,
  });
  const [deleteModal, setDeleteModal] = useState(false);
  const [bannerToDelete, setBannerToDelete] = useState(null);
  const [sm, updateSm] = useState(false);
  const [onSearch, setonSearch] = useState(Boolean(search));
  const [view, setView] = useState({
    edit: false,
    add: false,
  });

  useEffect(() => {
    if (data?.data) {
      setBanners(data.data);
    }
  }, [data]);

  useEffect(() => {
    if (search && currentPage !== 1) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("page", "1");
        return next;
      });
    }
  }, [search]);

  const updateQueryParam = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      next.set("page", "1");
      return next;
    });
  };

  const paginate = (pageNumber) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("page", String(pageNumber));
      return next;
    });
  };

  const saveOrder = (items) => {
    reorderBanners(
      { bannerIds: items.map((i) => i._id) },
      {
        onSuccess: () => {
          setBanners(items);
          setReorderModal(false);
        },
      },
    );
  };

  const openDeleteModal = (banner) => {
    setBannerToDelete(banner);
    setDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setBannerToDelete(null);
    setDeleteModal(false);
  };

  const confirmDelete = () => {
    if (bannerToDelete?._id) {
      deleteBanner(bannerToDelete._id);
    }
    closeDeleteModal();
  };

  const onFormCancel = () => {
    setView({ edit: false, add: false });
    setSelectedBanner(null);
  };

  const totalItems = data?.pagination?.total ?? banners.length;

  return (
    <React.Fragment>
      <Head title="Banners" />
      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle tag="h3" page>
                Banners
              </BlockTitle>
            </BlockHeadContent>
            <BlockHeadContent>
              {(hasPermission("banners.create") || hasPermission("banners.update")) && (
                <div className="toggle-wrap nk-block-tools-toggle">
                  <Button
                    className={`btn-icon btn-trigger toggle-expand me-n1 ${sm ? "active" : ""}`}
                    onClick={() => updateSm(!sm)}
                  >
                    <Icon name="menu-alt-r" />
                  </Button>
                  <div className="toggle-expand-content" style={{ display: sm ? "block" : "none" }}>
                    <ul className="nk-block-tools g-3">
                      {hasPermission("banners.update") && (
                        <li className="nk-block-tools-opt">
                          <Button color="secondary" onClick={() => setReorderModal(true)}>
                            <Icon name="move" />
                            <span>Reorder Banners</span>
                          </Button>
                        </li>
                      )}
                      {hasPermission("banners.create") && (
                        <li className="nk-block-tools-opt">
                          <Button color="primary" onClick={() => setView({ add: true, edit: false })}>
                            <Icon name="plus" />
                            <span>Create Banner</span>
                          </Button>
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              )}
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          <Card>
            <div className="card-inner border-bottom">
              <div className="card-title-group flex-wrap gap-2">
                <div className="card-title">
                  <h5 className="title">All Banners</h5>
                </div>
                <div className="card-tools d-flex flex-wrap align-items-center gap-2">
                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto" }}
                    value={statusFilter}
                    onChange={(e) => updateQueryParam("status", e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    {BANNER_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>

                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto" }}
                    value={typeFilter}
                    onChange={(e) => updateQueryParam("type", e.target.value)}
                  >
                    <option value="">All Types</option>
                    {BANNER_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>

                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto" }}
                    value={placementFilter}
                    onChange={(e) => updateQueryParam("placement", e.target.value)}
                  >
                    <option value="">All Placements</option>
                    {BANNER_PLACEMENTS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>

                  <Button
                    href="#search"
                    onClick={(ev) => {
                      ev.preventDefault();
                      setonSearch(true);
                    }}
                    className="btn-icon search-toggle toggle-search"
                  >
                    <Icon name="search" />
                  </Button>
                </div>

                <Search
                  onSearch={onSearch}
                  setonSearch={setonSearch}
                  placeholder="title or heading"
                />
              </div>
            </div>

            <div className="card-inner-group">
              <div className="card-inner p-0">
                {isLoading ? (
                  <LoadingSpinner />
                ) : banners.length > 0 ? (
                  <>
                    <DataTableBody className="is-compact">
                      <DataTableHead className="tb-tnx-head bg-white fw-bold text-secondary">
                        <DataTableRow>
                          <span className="tb-tnx-head bg-white text-secondary">Banner</span>
                        </DataTableRow>
                        <DataTableRow size="md">
                          <span className="tb-tnx-head bg-white text-secondary">Placements</span>
                        </DataTableRow>
                        <DataTableRow size="lg">
                          <span className="tb-tnx-head bg-white text-secondary">Schedule & Target</span>
                        </DataTableRow>
                        <DataTableRow size="md">
                          <span className="tb-tnx-head bg-white text-secondary">Performance</span>
                        </DataTableRow>
                        <DataTableRow>
                          <span className="tb-tnx-head bg-white text-secondary">Status</span>
                        </DataTableRow>
                        <DataTableRow className="nk-tb-col-tools">
                          <span className="tb-tnx-head bg-white text-secondary">Actions</span>
                        </DataTableRow>
                      </DataTableHead>

                      {banners.map((item) => {
                        const impressions = item?.analytics?.impressions ?? 0;
                        const uniqueViews = item?.analytics?.uniqueViews ?? 0;
                        const clicks = item?.analytics?.clicks ?? 0;
                        const ctr = item?.analytics?.ctr ?? 0;

                        return (
                          <DataTableItem key={item._id} className="text-secondary">
                            <DataTableRow>
                              <div className="d-flex align-items-center gap-3">
                                {item.imageUrl ? (
                                  <img
                                    src={item.imageUrl}
                                    alt={item.title}
                                    style={{
                                      width: "72px",
                                      height: "44px",
                                      objectFit: "cover",
                                      borderRadius: "6px",
                                    }}
                                  />
                                ) : (
                                  <div
                                    style={{
                                      width: "72px",
                                      height: "44px",
                                      borderRadius: "6px",
                                      backgroundColor: item.themeColor || "#1C3FB5",
                                    }}
                                  />
                                )}
                                <div>
                                  <div className="fw-semibold text-dark">
                                    {item.title || "Untitled Banner"}
                                  </div>
                                  {item.heading && (
                                    <div className="small text-muted text-truncate" style={{ maxWidth: "240px" }}>
                                      {item.heading}
                                    </div>
                                  )}
                                  <div className="d-flex flex-wrap gap-1 mt-1">
                                    <Badge color={getBadgeColor(BANNER_TYPES, item.type)} pill>
                                      {getLabel(BANNER_TYPES, item.type)}
                                    </Badge>
                                    <Badge color={getBadgeColor(BANNER_PRIORITIES, item.priority)} pill>
                                      {getLabel(BANNER_PRIORITIES, item.priority)}
                                    </Badge>
                                    <Badge color="light" className="text-dark" pill>
                                      {item.displayMode === "text_overlay" ? "Text Overlay" : "Image Only"}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            </DataTableRow>

                            <DataTableRow size="md">
                              <div className="d-flex flex-wrap gap-1" style={{ maxWidth: "200px" }}>
                                {(item.placements || []).map((place) => (
                                  <Badge key={place} color="light" className="text-dark">
                                    {getLabel(BANNER_PLACEMENTS, place, place)}
                                  </Badge>
                                ))}
                              </div>
                            </DataTableRow>

                            <DataTableRow size="lg">
                              <div className="small">
                                <div>
                                  {item.startDate || item.endDate ? (
                                    <>
                                      {item.startDate ? formatDateWithHyphen(item.startDate) : "Now"} →{" "}
                                      {item.endDate ? formatDateWithHyphen(item.endDate) : "No end"}
                                    </>
                                  ) : (
                                    "Always active"
                                  )}
                                </div>
                                <div className="text-muted">
                                  {getLabel(BANNER_AUDIENCES, item.targeting?.audience, "All Users")} •{" "}
                                  {item.frequency?.replace(/_/g, " ")}
                                </div>
                              </div>
                            </DataTableRow>

                            <DataTableRow size="md">
                              <div className="small">
                                <div>
                                  <strong>{impressions.toLocaleString()}</strong> views ({uniqueViews.toLocaleString()} unique)
                                </div>
                                <div className="text-muted">
                                  <strong>{clicks.toLocaleString()}</strong> clicks • CTR {ctr}%
                                </div>
                              </div>
                            </DataTableRow>

                            <DataTableRow>
                              <Badge color={getBadgeColor(BANNER_STATUSES, item.status)}>
                                {getLabel(BANNER_STATUSES, item.status)}
                              </Badge>
                            </DataTableRow>

                            <DataTableRow className="nk-tb-col-tools">
                              <ul className="nk-tb-actions gx-1 my-n1">
                                <li className="me-n1">
                                  <UncontrolledDropdown>
                                    <DropdownToggle
                                      tag="a"
                                      href="#more"
                                      onClick={(ev) => ev.preventDefault()}
                                      className="dropdown-toggle btn btn-icon btn-trigger"
                                    >
                                      <Icon name="more-h" />
                                    </DropdownToggle>
                                    <DropdownMenu end>
                                      <ul className="link-list-opt no-bdr">
                                        {hasPermission("banners.update") && (
                                          <>
                                            <li>
                                              <DropdownItem
                                                href="#edit"
                                                onClick={(e) => {
                                                  e.preventDefault();
                                                  setSelectedBanner(item);
                                                  setView({ add: false, edit: true });
                                                }}
                                              >
                                                <Icon name="edit" />
                                                <span>Edit</span>
                                              </DropdownItem>
                                            </li>
                                            {item.status !== "published" && (
                                              <li>
                                                <DropdownItem
                                                  href="#publish"
                                                  onClick={(e) => {
                                                    e.preventDefault();
                                                    updateStatus({ bannerId: item._id, status: "published" });
                                                  }}
                                                >
                                                  <Icon name="check-circle" className="text-success" />
                                                  <span>Publish</span>
                                                </DropdownItem>
                                              </li>
                                            )}
                                            {item.status !== "draft" && (
                                              <li>
                                                <DropdownItem
                                                  href="#draft"
                                                  onClick={(e) => {
                                                    e.preventDefault();
                                                    updateStatus({ bannerId: item._id, status: "draft" });
                                                  }}
                                                >
                                                  <Icon name="file-text" />
                                                  <span>Move to Draft</span>
                                                </DropdownItem>
                                              </li>
                                            )}
                                            {item.status !== "archived" && (
                                              <li>
                                                <DropdownItem
                                                  href="#archive"
                                                  onClick={(e) => {
                                                    e.preventDefault();
                                                    updateStatus({ bannerId: item._id, status: "archived" });
                                                  }}
                                                >
                                                  <Icon name="archive" className="text-warning" />
                                                  <span>Archive</span>
                                                </DropdownItem>
                                              </li>
                                            )}
                                          </>
                                        )}
                                        {hasPermission("banners.delete") && (
                                          <li>
                                            <DropdownItem
                                              tag="a"
                                              href="#delete"
                                              onClick={(ev) => {
                                                ev.preventDefault();
                                                openDeleteModal(item);
                                              }}
                                            >
                                              <Icon name="trash" className="text-danger" />
                                              <span className="text-danger">Delete</span>
                                            </DropdownItem>
                                          </li>
                                        )}
                                      </ul>
                                    </DropdownMenu>
                                  </UncontrolledDropdown>
                                </li>
                              </ul>
                            </DataTableRow>
                          </DataTableItem>
                        );
                      })}
                    </DataTableBody>

                    <div className="card-inner">
                      <PaginationComponent
                        itemPerPage={itemsPerPage}
                        totalItems={totalItems}
                        paginate={paginate}
                        currentPage={currentPage}
                      />
                    </div>
                  </>
                ) : (
                  <div className="text-center" style={{ paddingBlock: "2rem" }}>
                    <span className="text-silent">No banners found</span>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </Block>

        <AddBanner modal={view.edit} closeModal={onFormCancel} banner={selectedBanner} isEdit />
        <AddBanner modal={view.add} closeModal={onFormCancel} />

        <ReorderBanners
          modal={reorderModal}
          closeModal={() => setReorderModal(false)}
          banners={reorderData?.data || banners}
          saveOrder={saveOrder}
        />

        <Modal isOpen={deleteModal} toggle={closeDeleteModal} centered>
          <ModalHeader toggle={closeDeleteModal}>Delete Banner</ModalHeader>
          <ModalBody>
            {bannerToDelete?.imageUrl && (
              <div className="text-center mb-3">
                <img
                  src={bannerToDelete.imageUrl}
                  alt={bannerToDelete.title}
                  style={{ maxWidth: "100%", maxHeight: 110, borderRadius: 8 }}
                />
              </div>
            )}
            <p className="text-center fs-16px mb-1">
              Are you sure you want to delete <strong>{bannerToDelete?.title}</strong>?
            </p>
            <p className="text-center text-muted small mb-0">
              This will also remove its interaction history.
            </p>
          </ModalBody>
          <ModalFooter>
            <Button color="light" onClick={closeDeleteModal}>
              Cancel
            </Button>
            <Button color="danger" onClick={confirmDelete}>
              Delete
            </Button>
          </ModalFooter>
        </Modal>
      </Content>
    </React.Fragment>
  );
};

export default BannersPage;

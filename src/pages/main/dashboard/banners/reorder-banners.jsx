import React, { useEffect, useState } from "react";
import { Modal, ModalBody, ModalHeader, ModalFooter, Button, Badge } from "reactstrap";
import { DndContext, closestCenter, useSensor, useSensors, PointerSensor } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Icon } from "../../../../components/Component";
import { BANNER_STATUSES, BANNER_TYPES, getBadgeColor, getLabel } from "./bannerConstants";

const SortableBannerRow = ({ item, children }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item._id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: "grab",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="border rounded p-3 mb-2 d-flex align-items-center justify-content-between"
    >
      {children}
    </div>
  );
};

const ReorderBanners = ({ modal, closeModal, banners = [], saveOrder }) => {
  const [items, setItems] = useState([]);
  const [hasChanges, setHasChanges] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
  );

  useEffect(() => {
    if (banners && banners.length > 0) {
      setItems(banners);
      setHasChanges(false);
    } else {
      setItems([]);
      setHasChanges(false);
    }
  }, [banners, modal]);

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) {
      return;
    }

    setItems((currentItems) => {
      const oldIndex = currentItems.findIndex((i) => i._id === active.id);
      const newIndex = currentItems.findIndex((i) => i._id === over.id);

      if (oldIndex === -1 || newIndex === -1) return currentItems;

      const newArray = arrayMove(currentItems, oldIndex, newIndex);
      setHasChanges(true);
      return newArray;
    });
  };

  const handleSave = () => {
    if (saveOrder) {
      saveOrder(items);
    }
  };

  const handleCancel = () => {
    setItems(banners);
    setHasChanges(false);
    closeModal();
  };

  if (!items || items.length === 0) {
    return (
      <Modal isOpen={modal} toggle={closeModal} centered size="lg">
        <ModalHeader toggle={closeModal}>Reorder Banners</ModalHeader>
        <ModalBody>
          <div className="text-center py-4">
            <p className="text-muted mb-0">No banners available to reorder</p>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" onClick={closeModal}>
            Close
          </Button>
        </ModalFooter>
      </Modal>
    );
  }

  return (
    <Modal isOpen={modal} toggle={handleCancel} centered size="lg">
      <ModalHeader toggle={handleCancel}>Reorder Banners</ModalHeader>

      <ModalBody>
        <div className="mb-3">
          <p className="text-muted mb-0">
            Drag and drop banners to control their display priority (top = shown first).
          </p>
        </div>

        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd} sensors={sensors}>
          <SortableContext items={items.map((i) => i._id)} strategy={verticalListSortingStrategy}>
            {items.map((item) => (
              <SortableBannerRow key={item._id} item={item}>
                <div className="d-flex align-items-center w-100 gap-3">
                  <Icon name="menu" className="text-muted" style={{ fontSize: "20px" }} />

                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      style={{
                        width: "72px",
                        height: "48px",
                        objectFit: "cover",
                        borderRadius: "6px",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "72px",
                        height: "48px",
                        borderRadius: "6px",
                        backgroundColor: item.themeColor || "#1C3FB5",
                      }}
                    />
                  )}

                  <div className="flex-grow-1 overflow-hidden">
                    <div className="fw-medium text-dark text-truncate">
                      {item.title || item.heading || "Untitled Banner"}
                    </div>
                    <small className="text-muted">
                      {getLabel(BANNER_TYPES, item.type)} •{" "}
                      {Array.isArray(item.placements) ? item.placements.join(", ") : "dashboard"}
                    </small>
                  </div>

                  <Badge color={getBadgeColor(BANNER_STATUSES, item.status)}>
                    {getLabel(BANNER_STATUSES, item.status)}
                  </Badge>
                </div>
              </SortableBannerRow>
            ))}
          </SortableContext>
        </DndContext>

        {hasChanges && (
          <div className="mt-3">
            <small className="text-warning">
              <Icon name="info" /> You have unsaved order changes
            </small>
          </div>
        )}
      </ModalBody>

      <ModalFooter>
        <Button color="light" onClick={handleCancel}>
          Cancel
        </Button>
        <Button color="primary" onClick={handleSave} disabled={!hasChanges}>
          Save Order
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default ReorderBanners;

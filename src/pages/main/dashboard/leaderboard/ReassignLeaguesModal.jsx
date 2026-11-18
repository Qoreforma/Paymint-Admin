import React, { useState } from "react";
import { Modal, ModalHeader, ModalBody, ModalFooter, Button, Input, FormGroup, Label, Alert } from "reactstrap";
import { Icon } from "../../../../components/Component";

const ReassignLeaguesModal = ({ isOpen, toggle, onConfirm, isSubmitting }) => {
  const [confirmationInput, setConfirmationInput] = useState("");
  const REQUIRED_TEXT = "REASSIGN LEAGUES";
  const isMatch = confirmationInput.trim() === REQUIRED_TEXT;

  const handleClose = () => {
    setConfirmationInput("");
    toggle();
  };

  const handleConfirm = () => {
    if (isMatch) {
      onConfirm();
      handleClose();
    }
  };

  return (
    <Modal isOpen={isOpen} toggle={handleClose} centered className="modal-dialog-centered">
      <ModalHeader toggle={handleClose} className="bg-warning-dim">
        <span className="d-flex align-items-center gap-2 text-warning">
          <Icon name="alert-triangle" className="fs-18px" />
          <span className="fw-bold">Confirm League Reassignment</span>
        </span>
      </ModalHeader>
      <ModalBody>
        <Alert color="warning" className="d-flex align-items-start gap-2 mb-3">
          <Icon name="alert-circle" className="fs-18px mt-1 flex-shrink-0" />
          <div>
            <strong>Warning: Mid-Season League Threshold Change</strong>
            <p className="mb-0 fs-12px mt-1">
              You have modified volume boundaries for active leagues. Saving this change will re-evaluate all
              active participants and reassign them to new leagues based on their accumulated volume.
            </p>
          </div>
        </Alert>

        <p className="fs-13px text-muted mb-3">
          To confirm this operation, type <code>{REQUIRED_TEXT}</code> in the box below:
        </p>

        <FormGroup>
          <Label className="form-label fs-12px text-muted">Type confirmation text</Label>
          <Input
            type="text"
            placeholder={REQUIRED_TEXT}
            value={confirmationInput}
            onChange={(e) => setConfirmationInput(e.target.value)}
            autoFocus
          />
        </FormGroup>
      </ModalBody>
      <ModalFooter className="d-flex justify-content-between">
        <Button color="light" size="sm" onClick={handleClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          color="warning"
          size="sm"
          disabled={!isMatch || isSubmitting}
          onClick={handleConfirm}
        >
          {isSubmitting ? "Applying..." : "Confirm & Reassign Leagues"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default ReassignLeaguesModal;

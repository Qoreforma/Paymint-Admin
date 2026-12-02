import React, { useEffect, useState } from "react";
import { Modal, ModalBody, Form } from "reactstrap";
import { Icon, Button } from "../../../../components/Component";

const WithdrawalRestrictionModal = ({
  isOpen,
  closeModal,
  user,
  onConfirm,
  isSubmitting = false,
}) => {
  const isCurrentlyDisabled = Boolean(user?.withdrawalDisabled);
  const nextDisabled = !isCurrentlyDisabled;
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (isOpen) {
      setReason("");
    }
  }, [isOpen, user?._id, user?.id]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm({
      userId: user?.id || user?._id,
      disabled: nextDisabled,
      reason: nextDisabled ? reason.trim() || undefined : undefined,
    });
  };

  const fullName = [user?.firstname, user?.lastname].filter(Boolean).join(" ").trim() || user?.email || "this user";

  return (
    <Modal isOpen={isOpen} toggle={closeModal} className="modal-dialog-centered" size="md">
      <ModalBody>
        <a
          href="#cancel"
          onClick={(ev) => {
            ev.preventDefault();
            closeModal();
          }}
          className="close"
        >
          <Icon name="cross-sm" />
        </a>
        <div className="p-2">
          <h5 className="title">
            {nextDisabled ? "Disable Withdrawals & P2P Transfers" : "Re-enable Withdrawals & P2P Transfers"}
          </h5>
          <p className="text-soft fs-13px mt-2">
            {nextDisabled
              ? `Disabling withdrawals for ${fullName} will block bank withdrawals, bank transfers, and P2P wallet transfers. They can still log in, fund their wallet, and purchase airtime, data, and bills.`
              : `Re-enabling withdrawals for ${fullName} will restore their ability to withdraw to bank accounts and send P2P wallet transfers.`}
          </p>

          <Form className="mt-3" onSubmit={handleSubmit}>
            {nextDisabled && (
              <div className="form-group">
                <label className="form-label" htmlFor="withdrawal-restriction-reason">
                  Internal Reason <span className="text-soft">(optional, admin-only)</span>
                </label>
                <textarea
                  id="withdrawal-restriction-reason"
                  className="form-control"
                  rows="3"
                  maxLength={500}
                  placeholder="e.g. Pass-through activity review (Otgame inflows)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
            )}

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button
                type="button"
                color="light"
                outline
                onClick={closeModal}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                color={nextDisabled ? "warning" : "success"}
                disabled={isSubmitting}
              >
                {nextDisabled ? "Disable Withdrawals" : "Enable Withdrawals"}
              </Button>
            </div>
          </Form>
        </div>
      </ModalBody>
    </Modal>
  );
};

export default WithdrawalRestrictionModal;

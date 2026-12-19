import React, { useEffect, useMemo, useState } from "react";
import menu from "./MenuData";
import Icon from "../../components/icon/Icon";
import classNames from "classnames";
import { NavLink, Link, useLocation } from "react-router-dom";
import { userState } from "../../atoms/userState";
import { useRecoilValue } from "recoil";
import { useGetSupportStats } from "../../api/support";
import { useGetPendingTier3KycBadge } from "../../api/kyc";

const MenuHeading = ({ heading }) => {
  return (
    <li className="nk-menu-heading">
      <h6 className="overline-title text-primary-alt">{heading}</h6>
    </li>
  );
};

const MenuItem = ({
  icon,
  link,
  text,
  sub,
  subPanel,
  panel,
  sidebarToggle,
  newTab,
  mobileView,
  permission,
  badge,
  badgeColor,
  ...props
}) => {
  const { pathname } = useLocation();
  const user = useRecoilValue(userState);

  // console.log(props.permission);

  const toggleActionSidebar = (e) => {
    if (!sub && !newTab && mobileView) {
      sidebarToggle(e);
    }
  };

  const hideSideBarLink = useMemo(() => {
    if (permission === "all") {
      return false;
    } else if (user?.permissions?.includes(permission) || user?.permissions?.includes("*")) {
      return false;
    } else {
      return true;
    }
  }, [permission, user?.permissions]);

  // console.log(user?.permissions?.includes(permission), permission, user?.permissions);

  const menuHeight = (el) => {
    var totalHeight = [];
    for (var i = 0; i < el.length; i++) {
      var margin =
        parseInt(window.getComputedStyle(el[i]).marginTop.slice(0, -2)) +
        parseInt(window.getComputedStyle(el[i]).marginBottom.slice(0, -2));
      var padding =
        parseInt(window.getComputedStyle(el[i]).paddingTop.slice(0, -2)) +
        parseInt(window.getComputedStyle(el[i]).paddingBottom.slice(0, -2));
      var height = el[i].clientHeight + margin + padding;
      totalHeight.push(height);
    }
    totalHeight = totalHeight.reduce((sum, value) => (sum += value));
    return totalHeight;
  };

  const makeParentActive = (el, childHeight) => {
    let element = el.parentElement.parentElement.parentElement;
    let wrap = el.parentElement.parentElement;
    if (element.classList[0] === "nk-menu-item") {
      element.classList.add("active");
      const subMenuHeight = menuHeight(el.parentNode.children);
      wrap.style.height = subMenuHeight + childHeight - 50 + "px";
      makeParentActive(element);
    }
  };

  useEffect(() => {
    var element = document.getElementsByClassName("nk-menu-item active current-page");
    var arrayElement = [...element];

    arrayElement.forEach((dom) => {
      if (dom.parentElement.parentElement.parentElement.classList[0] === "nk-menu-item") {
        dom.parentElement.parentElement.parentElement.classList.add("active");
        const subMenuHeight = menuHeight(dom.parentNode.children);
        dom.parentElement.parentElement.style.height = subMenuHeight + "px";
        makeParentActive(dom.parentElement.parentElement.parentElement, subMenuHeight);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const menuToggle = (e) => {
    e.preventDefault();
    var self = e.target.closest(".nk-menu-toggle");
    var parent = self.parentElement;
    var subMenu = self.nextSibling;
    var subMenuItem = subMenu.childNodes;
    var parentSiblings = parent.parentElement.childNodes;
    var parentMenu = parent.closest(".nk-menu-wrap");
    //For Sub Menu Height
    var subMenuHeight = menuHeight(subMenuItem);
    // Get parent elements
    const getParents = (el, parentSelector) => {
      parentSelector = document.querySelector(".nk-menu");
      if (parentSelector === undefined) {
        parentSelector = document;
      }
      var parents = [];
      var p = el.parentNode;
      while (p !== parentSelector) {
        var o = p;
        parents.push(o);
        p = o.parentNode;
      }
      parents.push(parentSelector);
      return parents;
    };
    var parentMenus = getParents(self);
    if (!parent.classList.contains("active")) {
      // For Parent Siblings
      for (var j = 0; j < parentSiblings.length; j++) {
        parentSiblings[j].classList.remove("active");
        if (typeof parentSiblings[j].childNodes[1] !== "undefined") {
          parentSiblings[j].childNodes[1].style.height = 0;
        }
      }
      if (parentMenu !== null) {
        if (!parentMenu.classList.contains("sub-opened")) {
          parentMenu.classList.add("sub-opened");

          for (var l = 0; l < parentMenus.length; l++) {
            if (typeof parentMenus !== "undefined") {
              if (parentMenus[l].classList.contains("nk-menu-wrap")) {
                parentMenus[l].style.height = subMenuHeight + parentMenus[l].clientHeight + "px";
              }
            }
          }
        }
      }
      // For Current Element
      parent.classList.add("active");
      subMenu.style.height = subMenuHeight + "px";
    } else {
      parent.classList.remove("active");
      if (parentMenu !== null) {
        parentMenu.classList.remove("sub-opened");
        for (var k = 0; k < parentMenus.length; k++) {
          if (typeof parentMenus !== "undefined") {
            if (parentMenus[k].classList.contains("nk-menu-wrap")) {
              parentMenus[k].style.height = parentMenus[k].clientHeight - subMenuHeight + "px";
            }
          }
        }
      }
      subMenu.style.height = 0;
    }
  };

  // this removes all the "/" in the urls for sidebar links,
  // so as to maintain the active class for nested routes

  const matchedPath = useMemo(() => {
    let newLink;
    if (link === "/") {
      newLink = "/";
    } else {
      newLink = link?.replace(/[^a-zA-Z0-9- ]/g, "");
    }
    return newLink;
  }, [link]);

  // this removes all the "/" in the current pathname,
  // so as to maintain the active class for nested routes
  const currentPath = useMemo(() => {
    let newCurrentPath;
    if (pathname === "/") {
      newCurrentPath = "/";
    } else {
      newCurrentPath = pathname.replace(/[^a-zA-Z0-9- ]/g, "");
    }
    return newCurrentPath;
  }, [pathname]);

  const menuItemClass = classNames({
    "nk-menu-item": true,
    "has-sub": sub,
    "active current-page": currentPath.includes(matchedPath),
    "nk-menu-hide": hideSideBarLink,
  });
  return (
    <li className={menuItemClass} onClick={(e) => toggleActionSidebar(e)}>
      {newTab ? (
        <Link to={`${link}`} target="_blank" rel="noopener noreferrer" className="nk-menu-link">
          {icon ? (
            <span className="nk-menu-icon">
              <Icon name={icon} />
            </span>
          ) : null}
          <span className="nk-menu-text">{text}</span>
          {badge != null && badge !== "" && badge !== 0 ? (
            <span className={`nk-menu-badge badge ${badgeColor || "bg-danger text-white rounded-pill ms-auto px-2"}`}>
              {badge}
            </span>
          ) : null}
        </Link>
      ) : (
        <NavLink
          to={`${link}`}
          onClick={sub ? menuToggle : null}
          className={`nk-menu-link${sub ? " nk-menu-toggle" : ""}`}
        >
          {icon ? (
            <span className="nk-menu-icon">
              <Icon name={icon} />
            </span>
          ) : null}
          <span className="nk-menu-text">{text}</span>
          {badge != null && badge !== "" && badge !== 0 ? (
            <span className={`nk-menu-badge badge ${badgeColor || "bg-danger text-white rounded-pill ms-auto px-2"}`}>
              {badge}
            </span>
          ) : null}
        </NavLink>
      )}
      {sub ? (
        <div className="nk-menu-wrap">
          <MenuSub sub={sub} sidebarToggle={sidebarToggle} mobileView={mobileView} />
        </div>
      ) : null}
    </li>
  );
};

const PanelItem = ({ icon, link, text, subPanel, index, data, sidebarToggle, mobileView, setMenuData, ...props }) => {
  const menuItemClass = classNames({
    "nk-menu-item": true,
  });

  if (data === menu) {
    return (
      <li className={menuItemClass}>
        <Link to={`${link}`} className="nk-menu-link" onClick={() => setMenuData([menu[index]])}>
          {icon ? (
            <span className="nk-menu-icon">
              <Icon name={icon} />
            </span>
          ) : null}
          <span className="nk-menu-text">{text}</span>
        </Link>
      </li>
    );
  } else {
    return (
      <React.Fragment>
        {subPanel.map((item) => (
          <MenuItem
            key={item.text}
            link={item.link}
            icon={item.icon}
            text={item.text}
            sidebarToggle={sidebarToggle}
            sub={item.subMenu}
            mobileView={mobileView}
          />
        ))}
        <MenuHeading heading="Return to" />
        <li className={menuItemClass}>
          <Link to={`/`} className="nk-menu-link" onClick={() => setMenuData(menu)}>
            <span className="nk-menu-icon">
              <Icon name="dashlite-alt" />
            </span>
            <span className="nk-menu-text">Main Dashboard</span>
          </Link>
        </li>
        <li className={menuItemClass}>
          <Link to={`/components`} className="nk-menu-link" onClick={() => setMenuData(menu)}>
            <span className="nk-menu-icon">
              <Icon name="layers-fill" />
            </span>
            <span className="nk-menu-text">All Components</span>
          </Link>
        </li>
      </React.Fragment>
    );
  }
};

const MenuSub = ({ icon, link, text, sub, sidebarToggle, mobileView, ...props }) => {
  return (
    <ul className="nk-menu-sub" style={props.style}>
      {sub.map((item) => (
        <MenuItem
          link={item.link}
          icon={item.icon}
          text={item.text}
          sub={item.subMenu}
          key={item.text}
          newTab={item.newTab}
          sidebarToggle={sidebarToggle}
          mobileView={mobileView}
          permission={item.permission}
          badge={item.badge}
          badgeColor={item.badgeColor}
        />
      ))}
    </ul>
  );
};

const Menu = ({ sidebarToggle, mobileView }) => {
  const [data, setMenuData] = useState(menu);
  const user = useRecoilValue(userState);
  const canViewKyc =
    Array.isArray(user?.permissions) &&
    (user.permissions.includes("users.view") || user.permissions.includes("*"));

  const { data: supportStats } = useGetSupportStats();
  const { data: pendingKycData } = useGetPendingTier3KycBadge(canViewKyc);

  const queuedCount = supportStats?.data?.queued || 0;
  const activeCount = supportStats?.data?.active || 0;
  const pendingKycCount = useMemo(() => {
    return (
      pendingKycData?.pagination?.total ??
      pendingKycData?.data?.pagination?.total ??
      (Array.isArray(pendingKycData?.data) ? pendingKycData.data.length : 0)
    );
  }, [pendingKycData]);

  useEffect(() => {
    data.forEach((item, index) => {
      if (item.panel) {
        let found = item.subPanel.find((sPanel) => sPanel.link === window.location.pathname);
        if (found) {
          setMenuData([menu[index]]);
        }
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const enrichedData = useMemo(() => {
    return data.map((item) => {
      if (item.text === "Customer Support") {
        return {
          ...item,
          badge: queuedCount > 0 ? queuedCount : undefined,
          badgeColor: "bg-danger text-white rounded-pill ms-auto px-2",
          subMenu: item.subMenu?.map((subItem) => {
            if (subItem.text === "Ticket Queue") {
              return {
                ...subItem,
                badge: queuedCount > 0 ? queuedCount : undefined,
                badgeColor: "bg-danger text-white rounded-pill ms-auto px-2",
              };
            }
            if (subItem.text === "Live Chat Desk") {
              return {
                ...subItem,
                badge: activeCount > 0 ? activeCount : undefined,
                badgeColor: "bg-primary text-white rounded-pill ms-auto px-2",
              };
            }
            return subItem;
          }),
        };
      }
      if (item.text === "KYC Management") {
        return {
          ...item,
          badge: pendingKycCount > 0 ? pendingKycCount : undefined,
          badgeColor: "bg-danger text-white rounded-pill ms-auto px-2",
          subMenu: item.subMenu?.map((subItem) => {
            if (subItem.text === "KYC Verifications") {
              return {
                ...subItem,
                badge: pendingKycCount > 0 ? pendingKycCount : undefined,
                badgeColor: "bg-danger text-white rounded-pill ms-auto px-2",
              };
            }
            return subItem;
          }),
        };
      }
      return item;
    });
  }, [data, queuedCount, activeCount, pendingKycCount]);

  return (
    <ul className="nk-menu">
      {enrichedData.map((item, index) =>
        item.heading ? (
          <MenuHeading heading={item.heading} key={item.heading} />
        ) : item.panel ? (
          <PanelItem
            key={item.text}
            link={item.link}
            icon={item.icon}
            text={item.text}
            index={index}
            panel={item.panel}
            subPanel={item.subPanel}
            data={data}
            setMenuData={setMenuData}
            sidebarToggle={sidebarToggle}
            mobileView={mobileView}
          />
        ) : (
          <MenuItem
            key={item.text}
            link={item.link}
            icon={item.icon}
            text={item.text}
            sub={item.subMenu}
            panel={item.panel}
            subPanel={item.subPanel}
            sidebarToggle={sidebarToggle}
            mobileView={mobileView}
            permission={item.permission}
            badge={item.badge}
            badgeColor={item.badgeColor}
          />
        ),
      )}
    </ul>
  );
};

export default Menu;
